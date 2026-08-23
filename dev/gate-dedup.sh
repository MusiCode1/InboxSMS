#!/usr/bin/env bash
# שער הסלייс dedup-by-provider.
#
# GATE_PORT ולא PORT — PORT יורש מהסביבה (=4213 במכונה הזאת) והשער היה פונה לשרת זר.
# GATE_PORT2 — פורט לשרת-הדיבאג שהשער מרים ומכבה בעצמו (סעיף 5).
# GATE_LOG   — לוג השרת הראשי. סעיף 3 קורא רק את מה שנוסף לו *במהלך הריצה הזאת*.
set -uo pipefail
PORT="${GATE_PORT:?חובה להגדיר GATE_PORT (5173 הוא השרת של המשתמשת). ראה §0 בבריף}";   BASE="http://localhost:$PORT"
DBGPORT="${GATE_PORT2:-5275}"; DBGBASE="http://localhost:$DBGPORT"
LOG="${GATE_LOG:-/tmp/gate-dev.log}"
DBGLOG=/tmp/gate-dev-debug.log
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0

die(){ echo "GATE: ERROR — $1"; exit 2; }
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-44s ERR — שאילתה נכשלה\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-44s %s\n' "$1" "$2"; else printf '    ✗ %-44s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }
post(){ curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Signature: $(sig "$1")" -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma"; }
postd(){ curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Signature: $(sig "$1")" -F "event=SMS" -F "result=$1" "$DBGBASE/api/webhook/zadarma"; }
d1(){ npx wrangler d1 execute sms-inbox-db --local --command="$1" --json 2>/dev/null | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo ERR; }
rows(){ d1 "SELECT count(*) n FROM messages WHERE message='$1'"; }
tot(){ d1 "SELECT count(*) n FROM messages"; }
sync(){ curl -s -o /dev/null -m 90 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"; }
gt(){ case "$1|$2" in *ERR*) echo ERR;; *) [ "$1" -gt "$2" ] && echo yes || echo no;; esac; }
# 🔴 לא `grep -c … || echo 0`: על קובץ קיים בלי התאמות grep מדפיס "0" ויוצא 1, וה-|| מוסיף
# "0" שני ⇒ "0\n0" ≠ "0" ונפילה כוזבת. על קובץ חסר הוא היה מדפיס "0" ⇒ מעבר ריק. שניהם נמדדו.
cnt(){ [ -f "$1" ] || { echo ERR; return; }; tail -n +"$3" "$1" | grep -cE "$2" | head -1; }
yn(){ case "$1" in ERR) echo ERR;; 0) echo no;; *) echo yes;; esac; }
# מריץ את בדיקת-החיווט מול D1 אמיתי (miniflare). מחזיר ERR אם הסקריפט לא הדפיס טוקן.
bumpprobe(){ local o; o=$(node dev/probe-bump.mjs 2>/dev/null | sed -n 's/^PROBE_BUMP: //p'); [ -n "$o" ] && echo "$o" || echo ERR; }
PROBES='WEBHOOK_RAW|ZADARMA_PROBE_SIG|ZADARMA_PROBE_PAYLOAD|RETRYPROBE_500'
# הורג עץ-תהליכים שלם (npx wrangler dev מותיר צאצאי esbuild/workerd יתומים אם
# הורגים רק את ה-PID שמאזין לפורט — נמדד בפועל, ingest-worker קומיט 4).
# 🔴 סיגנל כפרמטר, לא -9 קבוע: kill -9 לא נותן ל-wrangler למחוק את רשומתו
# מרישום ה-dev, והרשומה נשארת יתומה עם פורט מת (כלב, בדיקת-שלב, ממצא 4).
# הקורא שולח TERM קודם וממתין; -9 רק אם התהליך לא הגיב.
killtree(){ local sig="$1" root="$2" kid; for kid in $(ps -o pid= --ppid "$root" 2>/dev/null); do killtree "$sig" "$kid"; done; kill "-$sig" "$root" 2>/dev/null; }

[ -n "$SEC" ] || die "ZADARMA_SECRET חסר ב-.env"
[ -n "$KEY" ] || die "API_KEY חסר ב-.env"
[ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "$BASE/api/webhook/zadarma?zd_echo=ping")" = 200 ] \
  || die "אין שרת על $PORT — הרם אותו לפי §0 של הבריף"
[ -f "$LOG" ] || die "לוג השרת ($LOG) אינו קיים — הרם את השרת עם > $LOG"
ss -ltnH "sport = :$DBGPORT" | grep -q . && die "פורט $DBGPORT תפוס. אל תהרוג תהליך זר — הגדר GATE_PORT2 לפורט פנוי"

# חלון-הלוג: סעיף 3 סופר רק שורות שנוספו מכאן והלאה. מנטרל לוג ישן משתיק/מרעיל.
FROM=$(( $(wc -l < "$LOG") + 1 ))
T="dedup-gate-$$"
R="{\"text\":\"$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
echo "PORT=$PORT · DBGPORT=$DBGPORT · LOG=$LOG (משורה $FROM) · SECRET len=${#SEC} · KEY len=${#KEY} · RUN=$$"

echo "--- 1. זדרמה: כל מסירה נשמרת (אין דדופ) ---"
post "$R" >/dev/null; sleep 1; post "$R" >/dev/null; sleep 1; post "$R" >/dev/null; sleep 1
chk "שלוש מסירות → שלוש שורות" "$(rows "$T")" 3

echo "--- 2. ה-webhook לעולם לא 500 ---"
chk "גוף שאינו form → 4xx"      "$(curl -s -o /dev/null -w '%{http_code}' -m 15 -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/webhook/zadarma")" 400
chk "result פגום → 200"         "$(curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Signature: $(sig 'not json')" -F "event=SMS" -F "result=not json" "$BASE/api/webhook/zadarma")" 200
chk "טקסט RETRYPROBE נשמר כרגיל" "$(post "{\"text\":\"RETRYPROBE-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}")" 200
# 🔴 מסלול-הכתיבה הכושל הוא היחיד שבו 500 = הודעה שאבודה לתמיד (פקודת-המשימה §8א).
# הטבלה מופלת ומשוחזרת מיד. שחזור ב-`execute --file` ולא ב-`migrations apply` — הפנקס אינו מתאפס.
npx wrangler d1 execute sms-inbox-db --local --command="DROP TABLE IF EXISTS messages" >/dev/null 2>&1 || die "DROP TABLE נכשל"
DROPCODE=$(post "{\"text\":\"DBDOWN-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}")
npx wrangler d1 execute sms-inbox-db --local --file=migrations/0001_create_messages.sql >/dev/null 2>&1 || die "שחזור הסכימה נכשל — הרץ ידנית d1 execute --file=migrations/0001_create_messages.sql"
chk "כתיבת D1 שנכשלת → 200"     "$DROPCODE" 200

echo "--- 3. מדידה כבויה כברירת מחדל ---"
chk "אין סמני-מדידה בלוג"        "$(cnt "$LOG" "$PROBES" "$FROM")" 0

echo "--- 4. ימות: סנכרון ראשון מכניס, שני לא מכפיל ---"
npx wrangler d1 execute sms-inbox-db --local --command="DELETE FROM messages WHERE provider='yemot'" >/dev/null 2>&1
B4=$(tot); sync; sleep 2
A1=$(tot); sync; sleep 2
A2=$(tot)
# בלי השורה הזאת סעיף 4 עובר ריק: ב-D1 שכבר מכיל את כל 53 השורות `inserted=0` בשתי הקריאות.
chk "סנכרון ראשון הכניס שורות"   "$(gt "$A1" "$B4")" yes
chk "סנכרון שני לא מוסיף שורות"  "$A1" "$A2"

echo "--- 5. מדידה נדלקת בדגל (הקוד עטוף, לא מחוק) ---"
: > "$DBGLOG"
DEBUG_WEBHOOK_RAW=1 DEBUG_RETRY_PROBE=1 NODE_OPTIONS=--dns-result-order=ipv4first \
  npx vite dev --port "$DBGPORT" --strictPort >> "$DBGLOG" 2>&1 &
for i in $(seq 1 60); do ss -ltnH "sport = :$DBGPORT" | grep -q . && break; sleep 1; done
ss -ltnpH "sport = :$DBGPORT" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u > /tmp/gate-dbg.pids
if [ ! -s /tmp/gate-dbg.pids ]; then
  printf '    ✗ %-44s שרת-הדיבאג לא עלה\n' "סעיף 5"; FAIL=1
else
  until [ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "$DBGBASE/api/webhook/zadarma?zd_echo=ping")" = 200 ]; do sleep 1; done
  DFROM=1
  postd "{\"text\":\"DBG-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}" >/dev/null
  chk "DEBUG_WEBHOOK_RAW=1 → WEBHOOK_RAW בלוג" "$(yn "$(cnt "$DBGLOG" 'WEBHOOK_RAW' "$DFROM")")" yes
  chk "DEBUG_RETRY_PROBE=1 → RETRYPROBE נותן 500" \
      "$(postd "{\"text\":\"RETRYPROBE-DBG-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}")" 500
  xargs -r kill < /tmp/gate-dbg.pids; sleep 3
  ss -ltnH "sport = :$DBGPORT" | grep -q . && echo "    ⚠ פורט $DBGPORT עדיין תפוס — PIDs ב-/tmp/gate-dbg.pids"
fi

echo "--- 5ב. פרובי-זדרמה (PROBE_SIG/PROBE_PAYLOAD) — עברו ל-Worker (ingest-worker קומיט 4) ---"
# 🔴 ZADARMA_PROBE_SIG/PAYLOAD כבר לא נכתבים בלוג של Pages — הקוד שמייצר אותם
# עבר ל-Worker. מרימים Worker-דיבאג בשם *אחר* (--name) כדי לא לחטוף את רישום
# ה-dev-registry הגלובלי של ה-Worker האמיתי (אביגיל r1 ממצא 5 · עובדות 14, 16).
WDBGPORT="${GATE_PORT3:?חובה להגדיר GATE_PORT3 ל-Worker-הדיבאג. ראה DoD 8 בבריף ingest-worker}"
WDBGBASE="http://localhost:$WDBGPORT"
WDBGLOG=/tmp/gate-ingest-debug.log
: > "$WDBGLOG"
eval "$(fnm env --shell bash 2>/dev/null)"; fnm use 22 >/dev/null 2>&1
CI=1 npx wrangler dev -c workers/ingest/wrangler.jsonc \
  --persist-to "$PWD/.wrangler/state" \
  --env-file "$PWD/.env" \
  --name sms-inbox-ingest-debug --var DEBUG_WEBHOOK_RAW:1 \
  --port "$WDBGPORT" --inspector-port "$((WDBGPORT + 1000))" \
  >> "$WDBGLOG" 2>&1 &
WDBGPID=$!
for i in $(seq 1 60); do ss -ltnH "sport = :$WDBGPORT" | grep -q . && break; sleep 1; done
if ! ss -ltnH "sport = :$WDBGPORT" | grep -q .; then
  printf '    ✗ %-44s Worker-הדיבאג לא עלה\n' "סעיף 5ב"; FAIL=1
else
  until [ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "$WDBGBASE/api/webhook/zadarma?zd_echo=ping")" = 200 ]; do sleep 1; done
  RW="{\"text\":\"WDBG-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
  curl -s -o /dev/null -m 15 -H "Signature: $(sig "$RW")" -F "event=SMS" -F "result=$RW" \
    "$WDBGBASE/api/webhook/zadarma" >/dev/null
  chk "DEBUG_WEBHOOK_RAW=1 → פרובי זדרמה בלוג (Worker)" "$(yn "$(cnt "$WDBGLOG" 'ZADARMA_PROBE_PAYLOAD' 1)")" yes
  # שורה נפרדת ל-SIG: בלעדיה מחיקת ZADARMA_PROBE_SIG לבדו עוברת את כל השער (אביגיל r1, ממצא 5).
  chk "DEBUG_WEBHOOK_RAW=1 → חתימת זדרמה בלוג (Worker)" "$(yn "$(cnt "$WDBGLOG" 'ZADARMA_PROBE_SIG' 1)")" yes
fi
# כיבוי מנומס: TERM ואז המתנה עד ~5 שניות; -9 רק אם עדיין חי (ראו הערה ליד killtree).
killtree TERM "$WDBGPID"
for i in $(seq 1 10); do kill -0 "$WDBGPID" 2>/dev/null || break; sleep 0.5; done
if kill -0 "$WDBGPID" 2>/dev/null; then
  echo "    ⚠ Worker-הדיבאג לא נענה ל-TERM תוך 5 שניות — kill -9"
  killtree KILL "$WDBGPID"
  sleep 1
fi
ss -ltnH "sport = :$WDBGPORT" | grep -q . && echo "    ⚠ פורט $WDBGPORT עדיין תפוס"
REG="$HOME/.config/.wrangler/registry/sms-inbox-ingest-debug"
chk "רשומת sms-inbox-ingest-debug נעלמה מהרישום" "$([ -f "$REG" ] && echo present || echo absent)" absent
[ -f "$REG" ] && rm -f "$REG"

echo "--- 6. חיווט insertWithBump מול D1 אמיתי (miniflare) ---"
# דרך HTTP אי אפשר לכפות שתי מסירות באותה מילישנייה — receive_date נגזר מהשעון.
# הסקריפט קורא ל-D1MessageStore ישירות עם חותמת קבועה (אביגיל r1, ממצא 4).
chk "ארבע מסירות באותה חותמת → שלוש שורות" "$(bumpprobe)" "rows=3 dates=000,001,002 dropped=yes"

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
