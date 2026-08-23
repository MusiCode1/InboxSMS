#!/usr/bin/env bash
# שער הסלייс ingest-worker. GATE_PORT ולא PORT.
set -uo pipefail
PORT="${GATE_PORT:-5173}"; WPORT="${GATE_WORKER_PORT:-8788}"
BASE="http://localhost:$PORT"; W="http://localhost:$WPORT"
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-48s ERR\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-48s %s\n' "$1" "$2"; else printf '    ✗ %-48s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
q(){ npx wrangler d1 execute sms-inbox-db --local --command="$1" --json 2>/dev/null \
     | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");o=json.loads(r[i:])[0]["results"];print(o[0][list(o[0])[0]] if o else "EMPTY")' 2>/dev/null || echo ERR; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }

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
chk "מייצא scheduled"  "$(grep -lc 'scheduled' workers/ingest/src/index.ts 2>/dev/null || echo 0)" 1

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

echo "--- 5. Pages קורא ל-Worker (Service Binding) ---"
chk "wrangler.jsonc של Pages מכיל services" "$(python3 -c "
import json,re,pathlib
try:
  t=re.sub(r'//.*','',pathlib.Path('wrangler.jsonc').read_text())
  print('yes' if json.loads(t).get('services') else 'no')
except Exception: print('no')" 2>/dev/null)" yes

echo "--- 6. אין רגרסיה ב-API ---"
chk "/api/messages עדיין 200" "$(curl -s -o /dev/null -w '%{http_code}' -m 40 -H "Authorization: Bearer $KEY" "$BASE/api/messages?limit=1")" 200
chk "בלי מפתח → 401"          "$(curl -s -o /dev/null -w '%{http_code}' -m 30 "$BASE/api/messages")" 401

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
