#!/usr/bin/env bash
# שער הסלייс utc-timestamps. GATE_PORT ולא PORT.
set -uo pipefail
# 🔴 בלי ברירת מחדל: 5173 הוא השרת של המשתמשת, ושער ששולח אליו סנכרון
# הוא נזק אמיתי. חסר GATE_PORT ⇒ עצירה מיידית עם הודעה.
PORT="${GATE_PORT:?חובה להגדיר GATE_PORT (5173 הוא השרת של המשתמשת). ראה §0 בבריף}"; BASE="http://localhost:$PORT"
SEC=$(grep '^ZADARMA_SECRET=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
FAIL=0
chk(){ if [ "$2" = "ERR" ] || [ "$3" = "ERR" ]; then printf '    ✗ %-46s ERR — שאילתה נכשלה\n' "$1"; FAIL=1; return; fi
       if [ "$2" = "$3" ]; then printf '    ✓ %-46s %s\n' "$1" "$2"; else printf '    ✗ %-46s %s (צפוי %s)\n' "$1" "$2" "$3"; FAIL=1; fi; }
q(){ npx wrangler d1 execute sms-inbox-db --local --command="$1" --json 2>/dev/null \
     | python3 -c 'import sys,json;r=sys.stdin.read();i=r.find("[");o=json.loads(r[i:])[0]["results"];print(o[0][list(o[0])[0]] if o else "EMPTY")' 2>/dev/null || echo ERR; }
sig(){ node -e 'const{createHmac}=require("node:crypto");process.stdout.write(Buffer.from(createHmac("sha1",process.argv[2]).update(process.argv[1]).digest("hex")).toString("base64"))' "$1" "$SEC"; }

# 🔴 תנאי-מוקדם -1: השרת שעונה על $PORT חייב להיות של **התיקייה הזאת**.
# בלעדיו השער מודד DB אחד (דרך HTTP) ומאמת DB אחר (דרך wrangler --local),
# וכותב ל-D1 של צ'קאאוט זר. זה קרה בפועל פעמיים בתכנון הסלייס הזה
# (אביגיל r4 ממצא 1, r5 ממצא 1). ABORT ולא שורה אדומה — אין טעם להמשיך למדוד.
srv(){ ME="$(pwd -P)"
  for pid in $(ss -ltnpH "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
    [ "$(readlink -f "/proc/$pid/cwd" 2>/dev/null)" = "$ME" ] && { echo MINE; return; }
  done
  ss -ltnH "sport = :$PORT" 2>/dev/null | grep -q . && echo FOREIGN || echo NONE; }
S=$(srv)
if [ "$S" != MINE ]; then
  echo "GATE: ABORT — פורט $PORT: $S (צפוי MINE)."
  echo "  NONE    → אין שרת. הרם vite dev מתוך $(pwd -P) על פורט פנוי והגדר GATE_PORT."
  echo "  FOREIGN → מאזין של תיקייה אחרת. בחר GATE_PORT אחר. ⛔ אל תהרוג תהליך זר."
  exit 1
fi
RC=$(curl -s -o /dev/null -w '%{http_code}' -m 15 "$BASE/")
if [ "$RC" != 200 ]; then echo "GATE: ABORT — השרת שלך על $PORT מחזיר $RC ולא 200."; exit 1; fi
echo "‏שרת: $PORT (‏שלי) · root=200"

echo "--- 0. תנאי-מוקדם: ב-D1 המקומי יש את שורות ימות שלפני ההמרה ---"
# 🔴 בלי השורה הזאת סעיפים 2 ו-3 הם ריקים מתוכן: ב-worktree חדש `.wrangler/state`
# מתחיל ריק, הסנכרון של סעיף 1 כותב שורות **חדשות** דרך מסלול-הכתיבה, ומימוש
# בלי מיגרציה בכלל עובר את כל השער. ראה §0 בבריף — חובה להעתיק את המצב.
chk "שורות ימות ב-D1 לפני הסנכרון" "$(q "SELECT CASE WHEN count(*)>=53 THEN 'ok' ELSE 'MISSING-'||count(*) END v FROM messages WHERE provider='yemot'")" ok
# 🔴 0ב — סעיף 0 לבדו **אינו מספיק**: ב-worktree עם D1 ריק, ההרצה הראשונה מאדימה
# אותו אבל הסנכרון שבה כותב 53 שורות, וההרצה **השנייה** רואה 53 ועוברת — על DB
# שהמיגרציה מעולם לא נגעה בו (אביגיל r1, ממצא 3). כאן נדרשת ראיה שהיא רצה **כאן**.
# ⚠️ הראיה היא פנקס המיגרציות ⇒ חובה `wrangler d1 migrations apply --local`.
# הרצה ב-`d1 execute --file` אינה רושמת בפנקס והשורה הזאת תאדים — וזה נכון.
chk "המיגרציה 0002 רשומה בפנקס המקומי" "$(q "SELECT CASE WHEN count(*)>0 THEN 'ok' ELSE 'MISSING' END v FROM d1_migrations WHERE name LIKE '0002_%'")" ok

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

# 6ב — בדיקות-**צורה** (grep), ולא כוח-אבחנה מלא: הן תופסות את הרגרסיה הממשית
# שהסלייס מייצר — `new Date(receive_date).toLocaleString()` תלוי-TZ-של-הצופה.
# נמדד: על `2026-08-16T10:10:02.000Z` הוא נותן 12:10:02 בברלין, 6:10:02 בניו-יורק
# ו-10:10:02 ב-SSR של Cloudflare (UTC) — לעומת 13:10:02 היום.
# ⚠️ `grep -c` סופר **שורות**, לא מופעים: בדיקה על `formatServerDate` לבדו הייתה
# מחזירה 2 (יבוא + שימוש). לכן שתי בדיקות נפרדות וממוקדות (אביגיל r1, ממצא 2).
chk "Message.svelte מייבא את formatServerDate" "$(grep -c 'import { formatServerDate }' src/lib/components/Message.svelte)" 1
chk "…ומפעיל אותו על receive_date"             "$(grep -c 'formatServerDate(message.receive_date)' src/lib/components/Message.svelte)" 1
chk "אין toLocaleString ערום על receive_date"  "$(grep -c 'receive_date).toLocaleString' src/lib/components/Message.svelte)" 0

echo "--- 7. המיגרציה נכונה גם על ימי-המעבר (סינתטי — אינו נוגע ב-D1 המקומי) ---"
chk "פרוב המיגרציה" "$(node dev/probe-utc-migration.mjs 2>/dev/null | grep -o '^PROBE_UTC: .*' || echo ERR)" \
    "PROBE_UTC: bare=1833 mismatches=0 iso_untouched=2 idempotent=yes anchors=3/3 healed=3/3"

[ $FAIL -eq 0 ] && { echo "GATE: PASS"; exit 0; } || { echo "GATE: FAIL"; exit 1; }
