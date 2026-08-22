#!/usr/bin/env bash
# שער הסלייס d1-migration-dedup.
# מריץ את המסלול המלא: webhook חתום → אחסון → ספירה.
# יוצא 0 רק אם כל 8 שורות-השער עברו. GATE: ERROR (exit 2) נבדל מ-GATE: FAIL (exit 1) —
# ERROR = בעיית סביבה (שרת לא זמין / הכנה נכשלה), לא באג מוצר.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ -z "${ZADARMA_SECRET:-}" ] && [ -f "$ROOT/.env" ] && { set -a; . "$ROOT/.env"; set +a; }
SECRET="${ZADARMA_SECRET:-test-secret}"

PORT="${GATE_PORT:-5173}"   # לא PORT — הוא יורש מהסביבה ושולח את השער לשרת אחר
BASE="http://localhost:$PORT"

cd "$ROOT"

echo "ZADARMA_SECRET length: ${#SECRET}"

sig() { node -e 'const{createHmac}=require("node:crypto");
process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SECRET"; }

# קוד תקין = בדיוק שלוש ספרות ולא 000. 000/ריק = שרת לא זמין → ERROR, לא FAIL.
is_valid_code() { [[ "$1" =~ ^[0-9]{3}$ ]] && [ "$1" != "000" ]; }

require_valid_code() {
    local code="$1" context="$2"
    if ! is_valid_code "$code"; then
        echo "GATE: ERROR ($context — קוד תגובה לא תקין: '$code')"
        exit 2
    fi
}

# post(): שולח webhook חתום עם result=$1 (JSON string), מחזיר קוד HTTP.
post() {
    local code
    code=$(curl -s -o /dev/null -w "%{http_code}" -m 15 -H "Signature: $(sig "$1")" \
        -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma")
    require_valid_code "$code" "POST"
    echo "$code"
}

# POST שאינו form-encoded → דרוש 400
post_json() {
    local code
    code=$(curl -s -o /dev/null -w "%{http_code}" -m 15 -H 'Content-Type: application/json' \
        -d '{"x":1}' "$BASE/api/webhook/zadarma")
    require_valid_code "$code" "POST (json)"
    echo "$code"
}

# form עם result פגום (לא JSON) → דרוש 200
post_notjson() {
    local code
    code=$(curl -s -o /dev/null -w "%{http_code}" -m 15 -F event=SMS -F result=notjson \
        "$BASE/api/webhook/zadarma")
    require_valid_code "$code" "POST (notjson)"
    echo "$code"
}

# rows(text): ספירה ממוקדת לפי טקסט-probe. הטקסט מוטמע ב---command עצמו —
# wrangler d1 execute --command דוחה '?' מילולי ('Wrong number of parameter bindings').
# הטקסטים קבועים בסקריפט ואינם מגיעים מקלט חיצוני — ההטמעה בטוחה.
rows() {
    npx wrangler d1 execute sms-inbox-db --local \
        --command="SELECT count(*) AS n FROM messages WHERE message = '$1'" --json 2>/dev/null \
        | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo "ERR"
}

# rows_total(): ספירה גלובלית ללא תנאי — לשורה 8 (ווידוא שלא נוספה שורה).
rows_total() {
    npx wrangler d1 execute sms-inbox-db --local \
        --command="SELECT count(*) AS n FROM messages" --json 2>/dev/null \
        | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");print(json.loads(r[i:])[0]["results"][0]["n"])' 2>/dev/null || echo "ERR"
}

# --- בדיקת השגה מוקדמת (לפני שורה 1) ---
PING=$(curl -s -o /dev/null -w "%{http_code}" -m 15 "$BASE/api/webhook/zadarma?zd_echo=ping")
require_valid_code "$PING" "preflight zd_echo"

# --- הכנה דטרמיניסטית (לפני שורה 1) ---
if ! npm run db:migrate:local >/dev/null 2>&1; then
    echo "GATE: ERROR (הכנה — db:migrate:local נכשל)"
    exit 2
fi
if ! npx wrangler d1 execute sms-inbox-db --local \
    --command="DELETE FROM messages WHERE message LIKE 'gate probe%'" >/dev/null 2>&1; then
    echo "GATE: ERROR (הכנה — ניקוי שורות probe נכשל)"
    exit 2
fi

# --- טקסטי-probe, כולם בקידומת 'gate probe ' (כדי שה-cleanup בריצה הבאה יתפוס את כולם) ---
T='gate probe 445566'
T2='gate probe text-b'
T3='gate probe src-c'
T4='gate probe dst-d'
S1=972501111111
S2=972502222222
D1=972559661922
D2=972559661933

msg() { # msg(text, source, destination)
    printf '{"text":"%s","caller_id":"%s","caller_did":"%s"}' "$1" "$2" "$3"
}

echo "--- שורה 1: webhook חתום נקלט ---"
C1=$(post "$(msg "$T" "$S1" "$D1")");  echo "    POST #1 → HTTP $C1   (דרוש 200)"
N1=$(rows "$T");                       echo "    rows(T) → $N1        (דרוש 1)"

# 🔴 הפוכה מהגרסה המקורית, במכוון. הגרסה ההיא ("מסירה חוזרת אינה מכפילה", N2=1)
# קידדה את **הבאג** שהסלייс dedup-by-provider מסיר: זדרמה מוסרת כל הודעה פעם אחת
# ואינה מנסה שוב (פקודת-המשימה §8א — 7 שליחות ↔ 7 מסירות; שני RETRYPROBE עם 500
# ולא נמסרו שוב ב-35 דקות), ולכן מסירה שנייה היא **הודעה שנייה**. בייצור נבלעו כך
# שש הודעות אמיתיות. השורה נשארת כאן ככיסוי-אי-רגרסיה בכיוון החדש.
echo "--- שורה 3: מסירה חוזרת נשמרת (זדרמה — אין דדופ) ---"
C2=$(post "$(msg "$T" "$S1" "$D1")")
N2=$(rows "$T")
echo "    POST #2 → HTTP $C2 · rows(T) → $N2   (דרוש 200 ו-2)"

echo "--- שורה 4: POST שאינו form-encoded ---"
C_JSON=$(post_json);                   echo "    POST json → HTTP $C_JSON   (דרוש 400)"

echo "--- שורה 5: message משתתף בפרדיקט ---"
post "$(msg "$T2" "$S1" "$D1")" > /dev/null
N_T2=$(rows "$T2");                    echo "    rows(T2) → $N_T2   (דרוש 1)"

echo "--- שורה 6: source משתתף בפרדיקט ---"
post "$(msg "$T3" "$S1" "$D1")" > /dev/null
post "$(msg "$T3" "$S2" "$D1")" > /dev/null
N_T3=$(rows "$T3");                    echo "    rows(T3) → $N_T3   (דרוש 2)"

echo "--- שורה 7: destination משתתף בפרדיקט ---"
post "$(msg "$T4" "$S1" "$D1")" > /dev/null
post "$(msg "$T4" "$S1" "$D2")" > /dev/null
N_T4=$(rows "$T4");                    echo "    rows(T4) → $N_T4   (דרוש 2)"

echo "--- שורה 8: form עם result פגום אינו 500 ---"
RT_BEFORE=$(rows_total)
C_NOTJSON=$(post_notjson)
RT_AFTER=$(rows_total)
echo "    POST notjson → HTTP $C_NOTJSON · rows_total לפני=$RT_BEFORE אחרי=$RT_AFTER   (דרוש 200 ושוויון)"

if [ "$C1" = 200 ] && [ "$N1" = 1 ] \
    && [ "$C2" = 200 ] && [ "$N2" = 2 ] \
    && [ "$C_JSON" = 400 ] \
    && [ "$N_T2" = 1 ] \
    && [ "$N_T3" = 2 ] \
    && [ "$N_T4" = 2 ] \
    && [ "$C_NOTJSON" = 200 ] && [ "$RT_AFTER" = "$RT_BEFORE" ]; then
    echo "GATE: PASS"
    exit 0
else
    echo "GATE: FAIL"
    exit 1
fi
