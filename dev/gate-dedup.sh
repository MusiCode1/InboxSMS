#!/usr/bin/env bash
# שער הסלייс dedup-by-provider.
# GATE_PORT ולא PORT — PORT יורש מהסביבה.
set -uo pipefail
PORT="${GATE_PORT:-5173}"; BASE="http://localhost:$PORT"
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-44s ERR — שאילתה נכשלה\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-44s %s\n' "$1" "$2"; else printf '    ✗ %-44s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }
post(){ curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Signature: $(sig "$1")" -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma"; }
rows(){ npx wrangler d1 execute sms-inbox-db --local --command="SELECT count(*) n FROM messages WHERE message='$1'" --json 2>/dev/null | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo ERR; }
tot(){ npx wrangler d1 execute sms-inbox-db --local --command="SELECT count(*) n FROM messages" --json 2>/dev/null | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo ERR; }

T="dedup-gate-$$"
R="{\"text\":\"$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}"
echo "--- 1. זדרמה: כל מסירה נשמרת (אין דדופ) ---"
post "$R" >/dev/null; sleep 1; post "$R" >/dev/null; sleep 1; post "$R" >/dev/null; sleep 1
chk "שלוש מסירות → שלוש שורות" "$(rows "$T")" 3

echo "--- 2. ה-webhook לעולם לא 500 ---"
chk "גוף שאינו form → 4xx"      "$(curl -s -o /dev/null -w '%{http_code}' -m 15 -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/webhook/zadarma")" 400
chk "result פגום → 200"         "$(curl -s -o /dev/null -w '%{http_code}' -m 15 -H "Signature: $(sig 'not json')" -F "event=SMS" -F "result=not json" "$BASE/api/webhook/zadarma")" 200
chk "טקסט RETRYPROBE נשמר כרגיל" "$(post "{\"text\":\"RETRYPROBE-$T\",\"caller_id\":\"972501111111\",\"caller_did\":\"972559661922\"}")" 200

echo "--- 3. מדידה כבויה כברירת מחדל ---"
chk "אין WEBHOOK_RAW בלוג"      "$(grep -c 'WEBHOOK_RAW' /tmp/gate-dev.log 2>/dev/null || echo 0)" 0

echo "--- 4. ימות: סנכרון חוזר אינו מכפיל ---"
B4=$(tot); curl -s -o /dev/null -m 60 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"; sleep 2
A1=$(tot); curl -s -o /dev/null -m 60 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"; sleep 2
A2=$(tot)
chk "סנכרון שני לא מוסיף שורות" "$A1" "$A2"

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
