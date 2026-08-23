#!/usr/bin/env bash
# שער הסלייс utc-timestamps. GATE_PORT ולא PORT.
set -uo pipefail
PORT="${GATE_PORT:-5173}"; BASE="http://localhost:$PORT"
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-46s ERR — שאילתה נכשלה\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-46s %s\n' "$1" "$2"; else printf '    ✗ %-46s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
q(){ npx wrangler d1 execute sms-inbox-db --local --command="$1" --json 2>/dev/null \
     | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");o=json.loads(r[i:])[0]["results"];print(o[0][list(o[0])[0]] if o else "EMPTY")' 2>/dev/null || echo ERR; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }

echo "--- 1. סנכרון ראשוני ---"
curl -s -o /dev/null -m 90 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"; sleep 2

echo "--- 2. כל חותמת ב-D1 היא UTC עם Z ---"
chk "שורות ימות שאינן ISO-Z"  "$(q "SELECT count(*) n FROM messages WHERE provider='yemot' AND receive_date NOT LIKE '%Z'")" 0
chk "שורות כלשהן שאינן ISO-Z"  "$(q "SELECT count(*) n FROM messages WHERE receive_date NOT LIKE '____-__-__T%Z'")" 0

echo "--- 3. ההמרה נכונה סמנטית, לא רק בפורמט ---"
# הודעת ימות ידועה: 2026-08-16 13:10:02 בשעון ישראל (IDT, +3) = 10:10:02Z
chk "13:10:02 שעון ישראל → 10:10:02Z" "$(q "SELECT count(*) n FROM messages WHERE provider='yemot' AND receive_date='2026-08-16T10:10:02.000Z'")" 1
# ואסור שתישמר כאילו הייתה UTC מלכתחילה
chk "לא נשמרה כ-13:10:02Z (המרה שלא קרתה)" "$(q "SELECT count(*) n FROM messages WHERE receive_date='2026-08-16T13:10:02.000Z'")" 0

echo "--- 4. סנכרון חוזר אינו מכפיל (הדדופ שרד את ההמרה) ---"
B=$(q "SELECT count(*) n FROM messages")
curl -s -o /dev/null -m 90 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"; sleep 2
chk "אותה ספירה אחרי סנכרון שני" "$(q "SELECT count(*) n FROM messages")" "$B"

echo "--- 5. זדרמה ממשיכה להיכתב UTC ---"
T="utc-gate-$$"
curl -s -o /dev/null -m 15 -H "Signature: $(sig "{\"text\":\"$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}")" \
  -F "event=SMS" -F "result={\"text\":\"$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}" "$BASE/api/webhook/zadarma"; sleep 2
chk "ההודעה החדשה ISO-Z" "$(q "SELECT count(*) n FROM messages WHERE message='$T' AND receive_date LIKE '____-__-__T%Z'")" 1

echo "--- 6. התצוגה ממירה חזרה לשעון ישראל ---"
chk "formatServerDate מציג שעון ישראל" "$(node -e '
const {formatServerDate}=require("./src/lib/pure/datetime.ts");
console.log(/13:10:02/.test(formatServerDate("2026-08-16T10:10:02.000Z"))?"yes":"no")' 2>/dev/null || echo ERR)" yes

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
