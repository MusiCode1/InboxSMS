#!/usr/bin/env bash
# שער הסלייס m2m-api-on-d1 — ה-API לסוכנים.
# מזריע נתונים דרך ה-webhook החתום, ואז בודק את האנדפוינטים.
# GATE_PORT ולא PORT — PORT יורש מהסביבה ושולח את השער לשרת אחר.
set -uo pipefail
PORT="${GATE_PORT:-5173}"
BASE="http://localhost:$PORT"
SECRET="${GATE_ZADARMA_SECRET:-$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')}"
KEY="${GATE_API_KEY:-$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')}"
FAIL=0
chk() { # chk <תיאור> <בפועל> <צפוי>
  if [ "$2" = "$3" ]; then printf '    ✓ %-46s %s\n' "$1" "$2"
  else printf '    ✗ %-46s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi
}
sig() { node -e 'const{createHmac}=require("node:crypto");
process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SECRET"; }
seed() { curl -s -o /dev/null -m 15 -H "Signature: $(sig "$1")" -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma"; }
code() { curl -s -o /dev/null -w '%{http_code}' -m 15 "$@"; }
jn()  { curl -s -m 15 "$@" | python3 -c 'import sys,json;d=json.load(sys.stdin);print(len(d.get("messages",[])))' 2>/dev/null || echo ERR; }
jnum(){ curl -s -m 15 "$@" | python3 -c 'import sys,json;d=json.load(sys.stdin);print(len(d.get("numbers",[])))' 2>/dev/null || echo ERR; }

echo "--- הזרעה: שתי הודעות לשני יעדים ---"
seed '{"text":"gate alpha 111111","caller_id":"972501111111","caller_did":"972559661922"}' >/dev/null
seed '{"text":"gate beta 222222","caller_id":"972502222222","caller_did":"972515131038"}'  >/dev/null

echo "--- 1. אימות ---"
chk "בלי מפתח → 401"            "$(code "$BASE/api/messages")" 401
chk "מפתח שגוי → 401"           "$(code -H 'Authorization: Bearer nope' "$BASE/api/messages")" 401
chk "X-API-Key תקין → 200"      "$(code -H "X-API-Key: $KEY" "$BASE/api/messages")" 200
chk "Bearer תקין → 200"         "$(code -H "Authorization: Bearer $KEY" "$BASE/api/messages")" 200

A=(-H "Authorization: Bearer $KEY")
echo "--- 2. /api/numbers ---"
chk "שני מספרים"                "$(jnum "${A[@]}" "$BASE/api/numbers")" 2

echo "--- 3. /api/messages וסינון ---"
chk "כל ההודעות ≥ 2"            "$([ "$(jn "${A[@]}" "$BASE/api/messages")" -ge 2 ] 2>/dev/null && echo yes || echo no)" yes
chk "dest מקומי מוצא בינלאומי"  "$(jn "${A[@]}" "$BASE/api/messages?dest=0559661922")" 1
chk "dest בינלאומי"             "$(jn "${A[@]}" "$BASE/api/messages?dest=972515131038")" 1
chk "dest בלי ספרות → נכשל סגור" "$(jn "${A[@]}" "$BASE/api/messages?dest=abc")" 0

echo "--- 4. סמנטיקת פרמטרים ---"
chk "limit=0 הוא אפס"           "$(jn "${A[@]}" "$BASE/api/messages?limit=0")" 0
chk "limit=abc → 400"           "$(code "${A[@]}" "$BASE/api/messages?limit=abc")" 400
chk "limit=-1 → 400"            "$(code "${A[@]}" "$BASE/api/messages?limit=-1")" 400

echo "--- 5. חנק המשיכה מהספקים ---"
jsync(){ curl -s -m 20 "$@" | python3 -c 'import sys,json;print(json.load(sys.stdin).get("synced"))' 2>/dev/null || echo ERR; }
chk "קריאה ראשונה מושכת"        "$(jsync "${A[@]}" "$BASE/api/messages")" True
chk "קריאה מיָדית נחנקת"        "$(jsync "${A[@]}" "$BASE/api/messages")" False
sleep "${GATE_THROTTLE_WAIT:-6}"
chk "אחרי פקיעת החנק — מושכת שוב" "$(jsync "${A[@]}" "$BASE/api/messages")" True
chk "התשובה נושאת fetchedAt"    "$(curl -s -m 20 "${A[@]}" "$BASE/api/messages" | python3 -c 'import sys,json;print("yes" if json.load(sys.stdin).get("fetchedAt") else "no")' 2>/dev/null || echo ERR)" yes

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
