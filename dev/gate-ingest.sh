#!/usr/bin/env bash
# שער הסלייס ingest-worker. GATE_PORT ולא PORT.
set -uo pipefail
PORT="${GATE_PORT:?חובה להגדיר GATE_PORT (5173 הוא השרת של המשתמשת). ראה §0 בבריף}"
WPORT="${GATE_WORKER_PORT:?חובה להגדיר GATE_WORKER_PORT. ראה §0 בבריף}"
BASE="http://localhost:$PORT"; W="http://localhost:$WPORT"
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-48s ERR\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-48s %s\n' "$1" "$2"; else printf '    ✗ %-48s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
gt(){ case "$1|$2" in *ERR*) echo ERR;; *) [ "$1" -gt "$2" ] && echo yes || echo no;; esac; }
q(){ npx wrangler d1 execute sms-inbox-db --local --command="$1" --json 2>/dev/null \
     | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");o=json.loads(r[i:])[0]["results"];print(o[0][list(o[0])[0]] if o else "EMPTY")' 2>/dev/null || echo ERR; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }
# הורג עץ-תהליכים שלם (npx wrangler dev מותיר צאצאי esbuild/workerd יתומים אם
# הורגים רק את ה-PID שמאזין לפורט — נמדד בפועל, ingest-worker קומיט 4, gate-dedup.sh §5ב).
killtree(){ local sig="$1" root="$2" kid; for kid in $(ps -o pid= --ppid "$root" 2>/dev/null); do killtree "$sig" "$kid"; done; kill "-$sig" "$root" 2>/dev/null; }

srv(){ ME="$(pwd -P)"
  for pid in $(ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
    [ "$(readlink -f "/proc/$pid/cwd" 2>/dev/null)" = "$ME" ] && { echo MINE; return; }
  done
  ss -ltnH "sport = :$1" 2>/dev/null | grep -q . && echo FOREIGN || echo NONE; }
for spec in "Pages:$PORT" "Worker:$WPORT"; do
  S=$(srv "${spec#*:}")
  [ "$S" = MINE ] || { echo "GATE: ABORT — ${spec%%:*} על פורט ${spec#*:}: $S (צפוי MINE)."; \
    echo "  NONE → הרם אותו מתוך $(pwd -P) לפי §0 בבריף. FOREIGN → בחר פורט אחר. ⛔ אל תהרוג תהליך זר."; exit 1; }
done

echo "--- 1. ה-Worker קיים ומוגדר ---"
chk "workers/ingest/wrangler.jsonc קיים"  "$([ -f workers/ingest/wrangler.jsonc ] && echo yes || echo no)" yes
chk "יש triggers.crons"                    "$(python3 -c "
import json,re,pathlib
try:
  t=pathlib.Path('workers/ingest/wrangler.jsonc').read_text()
  t=re.sub(r'//.*','',t)
  print('yes' if json.loads(t).get('triggers',{}).get('crons') else 'no')
except Exception: print('no')" 2>/dev/null)" yes
chk "יש binding ל-D1"                      "$(python3 -c "
import json,re,pathlib
try:
  t=re.sub(r'//.*','',pathlib.Path('workers/ingest/wrangler.jsonc').read_text())
  print('yes' if json.loads(t).get('d1_databases') else 'no')
except Exception: print('no')" 2>/dev/null)" yes

echo "--- 2. scheduled() קיים ומושך ---"
# 🔴 תוקן: grep -lc משלב שני דגלים סותרים — -l מנצח ומדפיס את שם הקובץ,
# לא ספירה, ולכן ההשוואה ל-1 לא יכולה לעבור לעולם (באג שקדם לקומיט 0, נתפס
# תוך כדי קומיט 2). grep -q על החתימה המדויקת בודק נוכחות בלי תלות במספר
# האזכורים המילוליים של "scheduled" בתגובות.
chk "מייצא scheduled"  "$(grep -q 'async scheduled(' workers/ingest/src/index.ts 2>/dev/null && echo yes || echo no)" yes

echo "--- 3. ה-webhook ב-Worker מאמת ושומר ---"
T="ingest-gate-$$"
R="{\"text\":\"$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
chk "POST חתום ל-Worker → 200" "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -H "Signature: $(sig "$R")" -F "event=SMS" -F "result=$R" "$W/api/webhook/zadarma" 2>/dev/null || echo ERR)" 200
sleep 2
chk "ההודעה נשמרה ב-D1"       "$(q "SELECT count(*) n FROM messages WHERE message='$T'")" 1
chk "חתימה שגויה → 401"        "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -H "Signature: bogus" -F "event=SMS" -F "result=$R" "$W/api/webhook/zadarma" 2>/dev/null || echo ERR)" 401
# חייב לענות 4xx אמיתי — לא "000" של שרת שאינו קיים, ולא 500
chk "גוף פגום → 4xx (ולא 500, ולא שרת מת)" "$(C=$(curl -s -o /dev/null -w '%{http_code}' -m 20 -X POST -H 'Content-Type: application/json' -d '{}' "$W/api/webhook/zadarma" 2>/dev/null); case "$C" in 4??) echo ok;; *) echo "$C";; esac)" ok
# IP מחוץ לרשימת-הפיתוח (127.0.0.1,::1 ב-.env) → 401. אביגיל, diff-review, ממצא 2 🔴:
# אף שער לא נגע בענף הזה קודם — הרשימה היא ההגנה היחידה כי חתימה אינה חובה (זדרמה.ts:93).
chk "IP מחוץ לרשימה (X-Forwarded-For) → 401" "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -H "Signature: $(sig "$R")" -H "X-Forwarded-For: 203.0.113.9" -F "event=SMS" -F "result=$R" "$W/api/webhook/zadarma" 2>/dev/null || echo ERR)" 401
# סלאש-סופי — הכתובת המדובקת בפועל בפאנל של זדרמה. ממצא 7 🟢.
chk "GET עם סלאש-סופי (zd_echo) ל-Worker → 200" "$(curl -s -o /dev/null -w '%{http_code}' -m 20 "$W/api/webhook/zadarma/?zd_echo=slash-$$" 2>/dev/null || echo ERR)" 200

echo "--- 4. cron ניתן להפעלה מקומית ---"
chk "/__scheduled מפעיל את ה-handler" "$(curl -s -o /dev/null -w '%{http_code}' -m 60 "$W/__scheduled" 2>/dev/null || echo ERR)" 200

echo "--- 5. Pages → Worker (Service Binding) ותאימות-אחורה ---"
chk "wrangler.jsonc של Pages מכיל services" "$(python3 -c "
import json,re,pathlib
try:
  t=re.sub(r'//.*','',pathlib.Path('wrangler.jsonc').read_text())
  print('yes' if json.loads(t).get('services') else 'no')
except Exception: print('no')" 2>/dev/null)" yes
# מחזיר "<status>/<X-Ingest-Worker או '->" מקריאה **אחת** — גם התוצאה וגם המקור
HF=/tmp/gate-ingest-h.$$
wsrc(){ local c h; c=$(curl -s -D"$HF" -o /dev/null -w '%{http_code}' -m 30 "$@" 2>/dev/null || echo 000)
        h=$(tr -d '\r' < "$HF" 2>/dev/null | sed -n 's/^[Xx]-[Ii]ngest-[Ww]orker: //p' | head -1)
        printf '%s/%s' "$c" "${h:--}"; }
T2="ingest-compat-$$"
R2="{\"text\":\"$T2\",\"caller_id\":\"972501111112\",\"caller_did\":\"972559661922\"}"
chk "POST חתום ל-Pages → 200, והתשובה מה-Worker" "$(wsrc -H "Signature: $(sig "$R2")" -F "event=SMS" -F "result=$R2" "$BASE/api/webhook/zadarma")" "200/sms-inbox-ingest"
sleep 2
chk "…וההודעה נכתבה ל-D1 שלי"                    "$(q "SELECT count(*) n FROM messages WHERE message='$T2'")" 1
chk "חתימה שגויה דרך Pages → 401 מה-Worker"      "$(wsrc -H "Signature: bogus" -F "event=SMS" -F "result=$R2" "$BASE/api/webhook/zadarma")" "401/sms-inbox-ingest"
chk "גוף פגום דרך Pages → 400 מה-Worker"          "$(wsrc -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/webhook/zadarma")" "400/sms-inbox-ingest"
chk "zd_echo דרך Pages → 200 מה-Worker"           "$(wsrc "$BASE/api/webhook/zadarma?zd_echo=ping-$$")" "200/sms-inbox-ingest"
chk "…והגוף הוא ההד עצמו"                        "$(curl -s -m 20 "$BASE/api/webhook/zadarma?zd_echo=ping-$$" 2>/dev/null || echo ERR)" "ping-$$"

echo "--- 6. אין רגרסיה ב-API ---"
chk "/api/messages עדיין 200" "$(curl -s -o /dev/null -w '%{http_code}' -m 40 -H "Authorization: Bearer $KEY" "$BASE/api/messages?limit=1")" 200
chk "בלי מפתח → 401"          "$(curl -s -o /dev/null -w '%{http_code}' -m 30 "$BASE/api/messages")" 401

echo "--- 7. אישורי הספקים אינם נקראים ב-Pages ---"
ing(){ [ -d src/lib/ingest ] || { echo MISSING; return; }; grep -rlE "$1" src/lib/ingest 2>/dev/null | wc -l; }
chk "אין קריאת סוד-ספק ב-routes/server"           "$(grep -rlE 'ZADARMA_(SECRET|KEY)|YEMOT_API_KEY|API_PASSWORD' src/routes src/lib/server 2>/dev/null | wc -l)" 0
chk "src/lib/ingest קיים ואינו מייבא \$env/\$app"  "$(ing "from '\\\$env|from '\\\$app")" 0
# 🔴 הדפוס הרחב ולא "server/providers" לבדו: שניים משלושת אתרי-השימוש הם יחסיים
# (sms-service.ts:5-6) ואינם מכילים את המחרוזת. נמדד ע"י אביגיל r1, ממצא 3.
chk "אין שאריות של providers/ (כולל יבוא יחסי)"   "$(grep -rlE "server/providers|from '\./providers|from '\.\./providers" src/ 2>/dev/null | wc -l)" 0
chk "תיקיית providers/ נמחקה"                      "$([ -d src/lib/server/providers ] && echo EXISTS || echo gone)" gone

echo "--- 8. אנדפוינטים פנימיים ב-Worker ---"
# בלי `|| echo …`: `curl -w '%{http_code}'` מדפיס `000` גם בכישלון, והנפילה-אחורה
# רק משרשרת `000000`. שרת מת ⇒ `000` ⇒ אדום. נמדד.
chk "/internal/sync בלי מפתח → 401"    "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -X POST "$W/internal/sync" 2>/dev/null)" 401
chk "/internal/numbers עם מפתח → 200"  "$(curl -s -o /dev/null -w '%{http_code}' -m 60 -H "Authorization: Bearer $KEY" "$W/internal/numbers" 2>/dev/null)" 200
chk "…ומחזיר לפחות מספר אחד"           "$(curl -s -m 60 -H "Authorization: Bearer $KEY" "$W/internal/numbers" 2>/dev/null | python3 -c 'import sys,json;print("yes" if json.load(sys.stdin).get("numbers") else "no")' 2>/dev/null || echo ERR)" yes

echo "--- 9. המשיכה עדיין מביאה שורות (אי-רגרסיה) ---"
# 🔴 מוחקים **חמש** שורות ימות ובודקים שהמשיכה מחזירה אותן. ספירה מוחלטת (>=50)
# אינה מסוגלת להיכשל: §0 צעד 3 מעתיק D1 שכבר בו 54 (אביגיל r1, ממצא 2).
# חמש **האחרונות** במכוון — שורת-העוגן של gate-utc.sh (16/08) אינה ביניהן.
npx wrangler d1 execute sms-inbox-db --local --command="DELETE FROM messages WHERE id IN (SELECT id FROM messages WHERE provider='yemot' ORDER BY receive_date DESC LIMIT 5)" >/dev/null 2>&1
B9=$(q "SELECT count(*) n FROM messages WHERE provider='yemot'")
S9=$(curl -s -m 90 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync" 2>/dev/null)
chk "/api/sync: inserted מספרי ו-errors ריק" "$(echo "$S9" | python3 -c 'import sys,json;d=json.load(sys.stdin);print("ok" if isinstance(d.get("inserted"),int) and d.get("errors")==[] else "BAD")' 2>/dev/null || echo ERR)" ok
sleep 2
chk "חמש השורות שנמחקו חזרו מהמשיכה"          "$(gt "$(q "SELECT count(*) n FROM messages WHERE provider='yemot'")" "$B9")" yes
rm -f "$HF"

echo "--- 10. קונפיג דמוי-ייצור: רשימת-ה-IP האמיתית, ו-scheduled() שמסוגל להאדים ---"
# Worker-דיבאג נפרד — --name אחר (לא לחטוף את רישום ה-Worker האמיתי, כמו gate-dedup.sh §5ב):
# ZADARMA_ALLOWED_IPS ריק ⇒ נופל לברירת-המחדל של הקוד (IPs אמיתיים של זדרמה, לא רשימת-הפיתוח),
# ו-API_URL מצביע על פורט מת ⇒ ימות בלתי-נגישה, בדיוק כמו אביגיל מדדה (diff-review, ממצא 3).
PDPORT="${GATE_PROD_DEBUG_PORT:?חובה להגדיר GATE_PROD_DEBUG_PORT — פורט פנוי ל-Worker-דיבאג דמוי-ייצור. ראה סעיף 10 ב-gate-ingest.sh}"
PDBASE="http://localhost:$PDPORT"
PDLOG=/tmp/gate-ingest-proddebug.log
: > "$PDLOG"
CI=1 npx wrangler dev -c workers/ingest/wrangler.jsonc \
  --persist-to "$PWD/.wrangler/state" \
  --env-file "$PWD/.env" \
  --name sms-inbox-ingest-proddebug \
  --var ZADARMA_ALLOWED_IPS: --var API_URL:http://127.0.0.1:9/ \
  --port "$PDPORT" --inspector-port "$((PDPORT + 1000))" \
  --test-scheduled \
  >> "$PDLOG" 2>&1 &
PDPID=$!
for i in $(seq 1 60); do ss -ltnH "sport = :$PDPORT" | grep -q . && break; sleep 1; done
if ! ss -ltnH "sport = :$PDPORT" | grep -q .; then
  printf '    ✗ %-48s Worker-הדיבאג דמוי-הייצור לא עלה\n' "סעיף 10"; FAIL=1
else
  R10A="{\"text\":\"ip-gate-prod-$$\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
  chk "IP אמיתי של זדרמה, ברירת-המחדל של הייצור → 200" \
    "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -H "Signature: $(sig "$R10A")" -H "X-Forwarded-For: 185.45.152.40" -F "event=SMS" -F "result=$R10A" "$PDBASE/api/webhook/zadarma" 2>/dev/null || echo ERR)" 200
  R10B="{\"text\":\"ip-gate-outside-$$\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
  chk "IP מחוץ לרשימה, ברירת-המחדל של הייצור → 401" \
    "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -H "Signature: $(sig "$R10B")" -H "X-Forwarded-For: 203.0.113.9" -F "event=SMS" -F "result=$R10B" "$PDBASE/api/webhook/zadarma" 2>/dev/null || echo ERR)" 401
  chk "ימות בלתי-נגישה → /__scheduled מאדים" \
    "$(curl -s -o /dev/null -w '%{http_code}' -m 60 "$PDBASE/__scheduled" 2>/dev/null || echo ERR)" 500
fi
killtree TERM "$PDPID" 2>/dev/null
for i in $(seq 1 10); do kill -0 "$PDPID" 2>/dev/null || break; sleep 0.5; done
kill -0 "$PDPID" 2>/dev/null && killtree KILL "$PDPID"
sleep 1
ss -ltnH "sport = :$PDPORT" | grep -q . && echo "    ⚠ פורט $PDPORT עדיין תפוס"
REGPD="$HOME/.config/.wrangler/registry/sms-inbox-ingest-proddebug"
chk "רשומת sms-inbox-ingest-proddebug נעלמה מהרישום" "$([ -f "$REGPD" ] && echo present || echo absent)" absent
[ -f "$REGPD" ] && rm -f "$REGPD"
rm -f "$PDLOG"

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
