import type { Message } from '$lib/types';

/**
 * מדיניות הדדופ — לפי **מסלול**, לא היוריסטיקה משותפת (פקודת-המשימה §8ב).
 *
 * זדרמה (webhook / push): מוסרת כל הודעה **פעם אחת** ואינה מנסה שוב — נמדד
 *   בייצור: 7 שליחות ↔ 7 מסירות, ושתי מסירות שקיבלו 500 לא חזרו ב-35 דקות.
 *   ⇒ **אין דדופ.** כל webhook הוא הודעה. הדדופ הקודם (השוואת תוכן בחלון של
 *   10 דקות) בלע שש הודעות אמיתיות בייצור.
 *
 * ימות (משיכה / pull): מחזירה את 100 האחרונות בכל משיכה, עם `receive_date`
 * **זהה בכל משיכה** ⇒ דדופ **מדויק על מפתח**, לא על חלון-זמן.
 *
 * 🔴 מפתח-הדדופ של ימות הוא `UNIQUE(source, receive_date, provider)` שבסכימה
 * (`migrations/0001`), ולא החמישייה ש-§8ב מונה. השלישייה **מכילה** את החמישייה:
 * כל כפילות-חמישייה היא גם כפילות-שלישייה. לכן פרדיקט חמישייה ב-SQL לא יוכל
 * לדחות דבר שהאילוץ לא דוחה — שורת-קוד שאי אפשר להפיל. **אל תוסיף אותו.**
 * הכיוון ההפוך אינו נכון (שתי הודעות שונות מאותו שולח באותה חותמת נבלעות),
 * והחלפת האילוץ מחייבת בניית-טבלה-מחדש — מחוץ ל-scope. ראו §9 ש"פ 1 בבריף.
 *
 * ⚠️ המדיניות נגזרת מה**מסלול**, לא משם-הספק: `insertMessage` = webhook = push,
 * `insertMessages` = משיכה = pull. מאז `ingest-worker`, `pullAll()` (ב-`src/lib/ingest/pull.ts`)
 * מושכת **מימות בלבד** — אין לזדרמה API לשליפה, ולכן היא אינה יושבת על מסלול
 * המשיכה כלל היום (`getProviders()` הישן, שרשם את שתי הספקיות למשיכה, נמחק
 * בקומיט 4 של ingest-worker; רשימת-הספקים המוכרת עברה ל-`src/lib/ingest/types.ts`,
 * לצורך ה-webhook בלבד). ביום שלזדרמה תהיה API לשליפה והיא תתווסף ל-`pullAll`,
 * היא תקבל את מדיניות-המפתח אוטומטית — זו ההתנהגות הרצויה; היא רשומה כאן כדי
 * שלא תתגלה כהפתעה.
 */
export const UNIQUE_COLUMNS = ['source', 'receive_date', 'provider'] as const;

export type UniqueTuple = Record<(typeof UNIQUE_COLUMNS)[number], string>;

export function uniqueTuple(m: Message, provider: string): UniqueTuple {
	return { source: m.source, receive_date: m.receive_date, provider };
}

/** מספר הניסיונות המרבי להכנסת מסירת-webhook יחידה. */
export const MAX_INSERT_ATTEMPTS = 3;

const ISO_Z_RE = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.)(\d{3})Z$/;

/**
 * מקדם חותמת **ISO-Z** במילישניות. מחרוזת שאינה ISO-Z מוחזרת **כמות שהיא** —
 * פרסינג שלה תלוי-TZ וסוטה ב-3 שעות בין המכונה הזאת לבין ריצת Workers.
 * הפונקציה רצה **רק במסלול ה-webhook** (`insertMessage`); מאז utc-timestamps
 * ימות ממירה ל-ISO-Z לפני שהיא מגיעה לכאן (`yemot.ts`), ולכן הקלט הערום
 * (`2026-08-16 13:10:02`) שהדוגמה הזו הדגימה בעבר כבר אינו רלוונטי למסלול
 * הזה — הפונקציה עצמה לא השתנתה.
 */
export function bumpReceiveDate(iso: string, ms: number = 1): string {
	if (!ISO_Z_RE.test(iso)) return iso;
	// ה-regex משמש כשומר-סף בלבד (פורמט הקלט). הנשא עצמו נעשה ע"י Date, לא
	// String(millis).padStart — זה האחרון לא נושא ל-שנייה הבאה כש-ms מגיע ל-1000+.
	return new Date(Date.parse(iso) + ms).toISOString();
}

/**
 * 🔴 האילוץ חל גם על זדרמה, ושם הוא **כן** יכול לבלוע: שתי מסירות שנוחתות
 * באותה מילישנייה חולקות `source` ו-`receive_date` (שנגזר מ-`Date.now()`
 * ב-`zadarma.ts`). "כל webhook = הודעה" מחייב לטפל.
 *
 * מריץ את `attempt` עד `MAX_INSERT_ATTEMPTS` פעמים; אחרי כל דחייה החותמת
 * מקודמת במילישנייה. מחזיר את החותמת **שנשמרה בפועל**, או `null` אם כולן נדחו.
 * אם הקידום אינו מזיז את המחרוזת (קלט שאינו ISO-Z) — עוצר מיד, בלי לולאה עקרה.
 */
export async function insertWithBump(
	receiveDate: string,
	attempt: (receiveDate: string) => Promise<boolean>
): Promise<string | null> {
	let rd = receiveDate;
	for (let i = 0; i < MAX_INSERT_ATTEMPTS; i++) {
		if (await attempt(rd)) return rd;
		const bumped = bumpReceiveDate(rd);
		if (bumped === rd) return null;
		rd = bumped;
	}
	return null;
}
