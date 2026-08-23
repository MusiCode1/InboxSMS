#!/usr/bin/env bash
# פורס את סודות ה-Worker (`sms-inbox-ingest`) — רשימה מפורשת, לא `wrangler pages
# secret bulk .env`. ⚠️ פעולת-משתמשת: דוחפת ל-Cloudflare האמיתי. סוכן אינו מריץ
# את הסקריפט הזה — כותב אותו בלבד (פקודת-המשימה, סבב-תיקונים ingest-worker).
#
# 🔴 ZADARMA_ALLOWED_IPS **אינו** ברשימה במכוון: `.env` המקומי מחזיק ערך-פיתוח
# (127.0.0.1,::1) שדוחה את כל מסירות זדרמה האמיתיות. בייצור המשתנה צריך להישאר
# לא-מוגדר לגמרי כדי שהקוד ייפול-אחורה ל-IPs האמיתיים של זדרמה
# (`ZADARMA_DEFAULT_ALLOWED_IPS` ב-`src/lib/ingest/zadarma.ts`). אם תרצו להגדיר
# רשימה מפורשת בייצור — עשו זאת ידנית, במודע, לא דרך הסקריפט הזה.
set -euo pipefail

# הסודות שה-Worker (ולא Pages) צריך: ארבעת אישורי-הספקים, API_KEY (לאימות
# /internal/*, נדרש גם ב-Worker וגם ב-Pages — אותו ערך משני הצדדים), ו-API_USERNAME
# (לא סוד — מספר-הטלפון של ימות — אבל דרוש ל-Worker כדי ש-/internal/numbers יחזיר אותו).
KEYS="ZADARMA_KEY ZADARMA_SECRET YEMOT_API_KEY API_PASSWORD API_KEY API_USERNAME"

[ -f .env ] || { echo "GATE: ERROR — .env לא נמצא. הרץ מהשורש של הריפו." >&2; exit 2; }

for K in $KEYS; do
	V=$(grep "^$K=" .env | head -1 | cut -d= -f2- | tr -d "'\"" | tr -d '\r\n')
	if [ -z "$V" ]; then
		echo "⚠ $K חסר או ריק ב-.env — מדלג (בדוק אם זה מכוון)" >&2
		continue
	fi
	echo "→ $K"
	printf '%s' "$V" | npx wrangler secret put "$K" -c workers/ingest/wrangler.jsonc
done

echo "סיום. ודא ש-ZADARMA_ALLOWED_IPS *לא* מוגדר על ה-Worker:"
echo "  npx wrangler secret list -c workers/ingest/wrangler.jsonc"
