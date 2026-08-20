#!/usr/bin/env bash
# שער הסלייס d1-migration-dedup.
# מריץ את המסלול המלא: webhook חתום → אחסון → ספירה.
# יוצא 0 רק אם ההודעה נשמרה ואין כפילות.
set -uo pipefail
PORT="${GATE_PORT:-5173}"   # לא PORT — הוא יורש מהסביבה ושולח את השער לשרת אחר
SECRET="${ZADARMA_SECRET:-test-secret}"
BASE="http://localhost:$PORT"

sig() { node -e 'const{createHmac}=require("node:crypto");
process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SECRET"; }

post() { curl -s -o /dev/null -w "%{http_code}" -m 15 -H "Signature: $(sig "$1")" \
          -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma"; }

rows() { npx wrangler d1 execute sms-inbox-db --local \
          --command="SELECT count(*) AS n FROM messages" --json 2>/dev/null \
        | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo "ERR"; }

R='{"text":"gate probe 445566","caller_id":"972501111111","caller_did":"972559661922"}'

echo "--- שורה 1: webhook חתום נקלט ---"
C1=$(post "$R");            echo "    POST #1 → HTTP $C1   (דרוש 200)"
echo "--- שורה 2: ההודעה נשמרה ---"
N1=$(rows);                 echo "    rows    → $N1        (דרוש 1)"
echo "--- שורה 3: מסירה חוזרת אינה מכפילה ---"
C2=$(post "$R"); N2=$(rows); echo "    POST #2 → HTTP $C2 · rows → $N2   (דרוש 200 ו-1)"

[ "$C1" = 200 ] && [ "$N1" = 1 ] && [ "$C2" = 200 ] && [ "$N2" = 1 ] \
  && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
