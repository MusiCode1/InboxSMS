#!/usr/bin/env bash
# שער הסלייס m2m-api-on-d1 — ה-API לסוכנים.
# מזריע נתונים דרך ה-webhook החתום, ואז בודק את האנדפוינטים מול D1 האמיתי.
#
# GATE_PORT ולא PORT — PORT יורש מהסביבה (4212 במכונה הזאת) ושולח את השער לשרת אחר.
# GATE: ERROR (exit 2) נבדל מ-GATE: FAIL (exit 1) — ERROR = בעיית סביבה, לא באג מוצר.
#
# 🔴 שלוש עובדות שמעצבות את השער הזה, כולן נמדדו (ראו docs/briefs/m2m-api-on-d1.md §0.5):
#   1. `/api/messages` מסנכרן מימות ⇒ 53 הודעות אמיתיות נוחתות ב-D1, **כולן** ליעד
#      972515131038. לכן ספירה גלובלית ליעד הזה אינה יכולה להיות 1. כל ספירה כאן
#      ממוקדת לפי טקסט-probe, עם nonce לכל ריצה.
#   2. `.wrangler/state` הוא פר-worktree, ו-`migrations apply` מדלג כשהמיגרציה כבר
#      רשומה גם אם הטבלה נמחקה. לכן ההכנה היא `d1 execute --file` (אידמפוטנטי).
#   3. חלון הדדופ (10 דק') בולע הזרעה חוזרת עם אותו טקסט ⇒ nonce, וניקוי 'gate %'.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
[ -f "$ROOT/.env" ] && { set -a; . "$ROOT/.env"; set +a; }

PORT="${GATE_PORT:?חובה להגדיר GATE_PORT — 5173 הוא השרת של המשתמשת. הרץ: eval "$(dev/serve-utc.sh env)"}"
BASE="http://localhost:$PORT"
SECRET="${GATE_ZADARMA_SECRET:-${ZADARMA_SECRET:-}}"
KEY="${GATE_API_KEY:-${API_KEY:-}}"
THROTTLE="${REFRESH_THROTTLE_SEC:-5}"
WAIT="${GATE_THROTTLE_WAIT:-$((THROTTLE + 2))}"
RUN="${GATE_RUN_ID:-$$}"
FAIL=0

echo "PORT=$PORT · ZADARMA_SECRET len=${#SECRET} · API_KEY len=${#KEY} · THROTTLE=${THROTTLE}s · WAIT=${WAIT}s · RUN=$RUN"

die_env() { echo "GATE: ERROR ($1)"; exit 2; }
is_valid_code() { [[ "$1" =~ ^[0-9]{3}$ ]] && [ "$1" != "000" ]; }

chk() { # chk <תיאור> <בפועל> <צפוי>
  if [ "$2" = "$3" ]; then printf '    ✓ %-44s %s\n' "$1" "$2"
  else printf '    ✗ %-44s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi
}

sig() { node -e 'const{createHmac}=require("node:crypto");
process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SECRET"; }

seed() { # seed <result-json> → קוד HTTP; כישלון בהזרעה = ERROR, לא FAIL
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 30 -H "Signature: $(sig "$1")" \
    -F "event=SMS" -F "result=$1" "$BASE/api/webhook/zadarma")
  is_valid_code "$code" && [ "$code" = 200 ] || die_env "הזרעה נכשלה — HTTP '$code'"
}

msg() { printf '{"text":"%s","caller_id":"%s","caller_did":"%s"}' "$1" "$2" "$3"; }

code() { curl -s -o /dev/null -w '%{http_code}' -m 30 "$@"; }

# jn: כמה הודעות בתשובה (סה"כ)
jn() { curl -s -m 30 "$@" | python3 -c 'import sys,json;print(len(json.load(sys.stdin).get("messages",[])))' 2>/dev/null || echo ERR; }

# jnum: כמה מספרים בתשובה
jnum() { curl -s -m 30 "$@" | python3 -c 'import sys,json;print(len(json.load(sys.stdin).get("numbers",[])))' 2>/dev/null || echo ERR; }

# jhas: האם המספר מופיע ברשימה
jhas() { local want="$1"; shift; curl -s -m 30 "$@" | python3 -c 'import sys,json;print("yes" if sys.argv[1] in json.load(sys.stdin).get("numbers",[]) else "no")' "$want" 2>/dev/null || echo ERR; }

# jt: כמה הודעות בתשובה נושאות בדיוק את טקסט-ה-probe — ספירה ממוקדת, לא מצטברת
jt() { local t="$1"; shift; curl -s -m 30 "$@" | python3 -c 'import sys,json;t=sys.argv[1];print(sum(1 for m in json.load(sys.stdin).get("messages",[]) if m.get("message")==t))' "$t" 2>/dev/null || echo ERR; }

# jf: שדה ברמה העליונה של התשובה
jf() { local f="$1"; shift; curl -s -m 30 "$@" | python3 -c 'import sys,json;v=json.load(sys.stdin).get(sys.argv[1]);print("" if v is None else v)' "$f" 2>/dev/null || echo ERR; }

# jkey: האם השדה קיים ברמה העליונה (בניגוד ל-jf, מבדיל בין "חסר" ל-"קיים וריק/אפס")
jkey() { local f="$1"; shift; curl -s -m 30 "$@" | python3 -c 'import sys,json;print("yes" if sys.argv[1] in json.load(sys.stdin) else "no")' "$f" 2>/dev/null || echo ERR; }

d1() { npx wrangler d1 execute sms-inbox-db --local --command="$1" >/dev/null 2>&1; }

# --- בדיקות-סביבה מוקדמות (כל כישלון כאן = ERROR, לא FAIL) ---
[ -n "$SECRET" ] || die_env "ZADARMA_SECRET חסר — בלעדיו ה-webhook מחזיר 401 וההזרעה מדמה באג לא-קיים"
[ -n "$KEY" ]    || die_env "API_KEY חסר — בלעדיו כל שורות האימות חסרות משמעות"
PING=$(code "$BASE/api/webhook/zadarma?zd_echo=ping")
is_valid_code "$PING" || die_env "השרת אינו מגיב על $BASE — קוד '$PING'"

# --- הכנה דטרמיניסטית ---
# execute --file ולא migrations apply: הראשון אידמפוטנטי ובונה את הטבלה גם כשהמיגרציה
# כבר רשומה ב-d1_migrations אך הטבלה נמחקה (מצב שנמדד במכונה הזאת).
npx wrangler d1 execute sms-inbox-db --local --file=migrations/0001_create_messages.sql >/dev/null 2>&1 \
  || die_env "הכנה — יצירת סכימה נכשלה"
d1 "DELETE FROM messages WHERE message LIKE 'gate %'" || die_env "הכנה — ניקוי שורות probe נכשל"

TA="gate m2m alpha $RUN"
TB="gate m2m beta $RUN"
TOLD="gate m2m old $RUN"
DID_A=972559661922   # מספר זדרמה — יעד נקי מהודעות ימות
DID_B=972515131038   # מספר ימות — יעד שנושא 53 הודעות אמיתיות אחרי הסנכרון הראשון
SRC_A=972501111111
SRC_B=972502222222

echo "--- הזרעה: שתי הודעות טריות לשני יעדים + שורה ישנה בפורמט ימות ---"
seed "$(msg "$TA" "$SRC_A" "$DID_A")"
seed "$(msg "$TB" "$SRC_B" "$DID_B")"
# שורה ישנה עם חותמת-זמן בפורמט של ימות (בלי אזור זמן) — היעד של `since`
d1 "INSERT INTO messages (message,source,destination,receive_date,provider) VALUES ('$TOLD','972503333333','$DID_A','2020-01-01 10:00:00','yemot')" \
  || die_env "הכנה — הזרעת שורה ישנה נכשלה"

A=(-H "Authorization: Bearer $KEY")

echo "--- 1. אימות ---"
chk "בלי מפתח → 401"             "$(code "$BASE/api/messages")" 401
chk "מפתח שגוי → 401"            "$(code -H 'Authorization: Bearer nope' "$BASE/api/messages")" 401
chk "X-API-Key תקין → 200"       "$(code -H "X-API-Key: $KEY" "$BASE/api/messages")" 200
chk "Bearer תקין → 200"          "$(code "${A[@]}" "$BASE/api/messages")" 200
chk "numbers דורש מפתח → 401"    "$(code "$BASE/api/numbers")" 401

echo "--- 2. /api/numbers ---"
chk "שני מספרים"                 "$(jnum "${A[@]}" "$BASE/api/numbers")" 2
chk "כולל מספר ימות"             "$(jhas 0515131038 "${A[@]}" "$BASE/api/numbers")" yes
chk "כולל מספר זדרמה"            "$(jhas 0559661922 "${A[@]}" "$BASE/api/numbers")" yes

echo "--- 3. /api/messages וסינון ---"
chk "כל ההודעות ≥ 3"             "$([ "$(jn "${A[@]}" "$BASE/api/messages?limit=1000")" -ge 3 ] 2>/dev/null && echo yes || echo no)" yes
chk "dest מקומי מוצא בינלאומי"   "$(jt "$TA" "${A[@]}" "$BASE/api/messages?dest=0559661922&limit=1000")" 1
chk "dest אינו דולף ליעד אחר"    "$(jt "$TB" "${A[@]}" "$BASE/api/messages?dest=0559661922&limit=1000")" 0
chk "dest בינלאומי"              "$(jt "$TB" "${A[@]}" "$BASE/api/messages?dest=972515131038&limit=1000")" 1
chk "dest בלי ספרות → נכשל סגור" "$(jn "${A[@]}" "$BASE/api/messages?dest=abc")" 0
chk "sender מקומי מוצא בינלאומי" "$(jt "$TA" "${A[@]}" "$BASE/api/messages?sender=0501111111&limit=1000")" 1
chk "sender אינו דולף לשולח אחר" "$(jt "$TB" "${A[@]}" "$BASE/api/messages?sender=0501111111&limit=1000")" 0

echo "--- 4. חלון זמן (since = שניות אחורה) ---"
chk "since=120 מכיל את הטרייה"   "$(jt "$TA" "${A[@]}" "$BASE/api/messages?since=120&limit=1000")" 1
chk "since=120 מוציא את הישנה"   "$(jt "$TOLD" "${A[@]}" "$BASE/api/messages?since=120&limit=1000")" 0
chk "בלי since — הישנה מוחזרת"   "$(jt "$TOLD" "${A[@]}" "$BASE/api/messages?limit=1000")" 1
chk "since=abc → 400"            "$(code "${A[@]}" "$BASE/api/messages?since=abc")" 400
chk "since=-1 → 400"             "$(code "${A[@]}" "$BASE/api/messages?since=-1")" 400

echo "--- 5. סמנטיקת limit ---"
chk "limit=0 הוא אפס"            "$(jn "${A[@]}" "$BASE/api/messages?limit=0")" 0
chk "limit=1 הוא אחד"            "$(jn "${A[@]}" "$BASE/api/messages?limit=1")" 1
chk "limit=abc → 400"            "$(code "${A[@]}" "$BASE/api/messages?limit=abc")" 400
chk "limit=-1 → 400"             "$(code "${A[@]}" "$BASE/api/messages?limit=-1")" 400

echo "--- 6. חנק המשיכה מהספקים ---"
# השורות 1-5 כבר קראו ל-/api/messages פעמים רבות, ולכן החנק פעיל עכשיו.
# בלי ההמתנה הזאת השורה הראשונה כאן נכשלת מסיבת-תזמון ולא מבאג.
sleep "$WAIT"
S1=$(jf synced   "${A[@]}" "$BASE/api/messages?limit=1")
F1=$(jf fetchedAt "${A[@]}" "$BASE/api/messages?limit=1")
S2=$(jf synced   "${A[@]}" "$BASE/api/messages?limit=1")
F2=$(jf fetchedAt "${A[@]}" "$BASE/api/messages?limit=1")
chk "קריאה ראשונה מושכת"         "$S1" True
chk "קריאה מיָדית נחנקת"          "$S2" False
chk "התשובה נושאת fetchedAt"     "$([ -n "$F1" ] && [ "$F1" != ERR ] && echo yes || echo no)" yes
chk "fetchedAt קפוא בזמן חנק"    "$([ -n "$F1" ] && [ "$F1" != ERR ] && [ "$F1" = "$F2" ] && echo yes || echo no)" yes
sleep "$WAIT"
S3=$(jf synced   "${A[@]}" "$BASE/api/messages?limit=1")
F3=$(jf fetchedAt "${A[@]}" "$BASE/api/messages?limit=1")
chk "אחרי פקיעת החנק — מושכת שוב" "$S3" True
chk "fetchedAt התקדם"            "$([ -n "$F3" ] && [ "$F3" != "$F1" ] && [ "$F3" != ERR ] && echo yes || echo no)" yes

echo "--- 7. /api/sync — מה שה-cron יקרא אליו ---"
# הסעיף רץ אחרון כי הוא מחדש את חותמת הסנכרון. (הוא לא היה "מרעיל" את סעיף 6:
# ל-6 יש `sleep $WAIT` משלו שמפקיע כל חותמת קודמת. זו פשטות, לא תלות.)
chk "POST בלי מפתח → 401"        "$(code -X POST "$BASE/api/sync")" 401

# 🔴 ההמתנה הזאת היא מה שנותן לשורה האחרונה בסעיף את כוח-האבחנה שלה: אחריה אין
# בנמצא שום חותמת בתוקף, ולכן חנק שיימדד בסוף יכול היה להיווצר רק ע"י ה-POST.
sleep "$WAIT"
chk "POST עם מפתח → 200"         "$(code -X POST "${A[@]}" "$BASE/api/sync")" 200
chk "מחזיר inserted"             "$(jkey inserted -X POST "${A[@]}" "$BASE/api/sync")" yes
# 🔴 "מתעלם מהחנק" חייב להימדד בראיה שמבדילה משיכה-אמיתית מחנק. קוד 200 לבדו
# אינו כזה: מימוש שנחנק ומחזיר {synced:false} יחזיר 200 גם הוא, והשורה לא תוכל
# להיכשל. שתי קריאות POST רצופות חייבות לשאת שתי חותמות שונות.
Y1=$(jf fetchedAt -X POST "${A[@]}" "$BASE/api/sync")
Y2=$(jf fetchedAt -X POST "${A[@]}" "$BASE/api/sync")
chk "מתעלם מהחנק — fetchedAt מתקדם" "$([ -n "$Y1" ] && [ "$Y1" != ERR ] && [ "$Y1" != "$Y2" ] && echo yes || echo no)" yes

# 🔴 ארבע השורות שמעליי מודדות את *המעטפת* של האנדפוינט — קוד, שדה, אי-חניקה.
# כולן ירוקות גם מול ראוט-בובה שמחזיר {inserted:0, fetchedAt:now} בלי למשוך כלום.
# השורה הזאת מודדת מה הוא *עשה*: אם הוא באמת סנכרן, הוא חידש את `sync:last`,
# ולכן GET שמגיע מיד אחריו חייב להיחנק. היא מאכפת את ההכרעה של §9 ש"פ 9
# (syncNow מתעלם מהחנק אך כן כותב אותו) — שאחרת אין לה ולו בדיקה אחת.
# תלוי ב-`sleep $WAIT` שלמעלה: בלעדיו חותמת ישנה מסעיף 6 הייתה מוליכה שולל.
chk "POST מחדש את חותמת החנק"    "$(jf synced "${A[@]}" "$BASE/api/messages?limit=1")" False

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
