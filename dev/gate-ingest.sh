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

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
