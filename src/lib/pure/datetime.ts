/**
 * פרסינג ותצוגה של חותמות הזמן של call2all.
 *
 * מודול טהור — ראו את ההערה ב-`phone.ts`.
 *
 * הרקע: `server_date` מגיע כ-`2024-07-30 22:40:54`, בלי אזור זמן
 * (api-doc.md). `new Date()` על מחרוזת כזו מפרש אותה כזמן *מקומי*, ולכן
 * על host ב-UTC כל הודעה נראית 3 שעות בעתיד וחלון `since` מפסיק לסנן.
 */

/** אזור הזמן שבו call2all רושם את `server_date`. */
export const DEFAULT_TIMEZONE = 'Asia/Jerusalem';

const BARE_DATETIME = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/;

function timezoneOffsetMs(timestamp: number, timeZone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hour12: false,
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit'
	}).formatToParts(new Date(timestamp));

	const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
	// ICU מחזיר לפעמים "24" לחצות כש-hour12:false.
	const asIfUtc = Date.UTC(
		get('year'),
		get('month') - 1,
		get('day'),
		get('hour') % 24,
		get('minute'),
		get('second')
	);
	return asIfUtc - timestamp;
}

/**
 * מפרש `server_date` לחותמת זמן, בלי תלות ב-TZ של המכונה או של הדפדפן.
 * מחרוזת שכבר נושאת אזור זמן (ISO עם `Z` או `±hh:mm`) מפורשת כרגיל.
 */
export function parseServerDate(value: unknown, timeZone: string = DEFAULT_TIMEZONE): number {
	const raw = String(value ?? '').trim();
	if (!raw) return NaN;

	const m = BARE_DATETIME.exec(raw);
	if (!m) return new Date(raw).getTime();

	const [, year, month, day, hour, minute, second] = m;
	const asIfUtc = Date.UTC(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hour),
		Number(minute),
		Number(second ?? '0')
	);

	// שתי איטרציות מייצבות את התוצאה גם סביב מעבר שעון קיץ.
	let ts = asIfUtc - timezoneOffsetMs(asIfUtc, timeZone);
	ts = asIfUtc - timezoneOffsetMs(ts, timeZone);
	return ts;
}

/** מציג את חותמת הזמן בשעון שבו call2all רשם אותה. */
export function formatServerDate(
	value: unknown,
	locale = 'he-IL',
	timeZone: string = DEFAULT_TIMEZONE
): string {
	const ts = parseServerDate(value, timeZone);
	if (!Number.isFinite(ts)) return String(value ?? '');
	return new Date(ts).toLocaleString(locale, {
		timeZone,
		dateStyle: 'short',
		timeStyle: 'medium'
	});
}

/**
 * מנרמל חותמת לצורת האחסון היחידה: ISO-8601 ב-UTC עם `Z`.
 * קלט שכבר נושא אזור-זמן (`Z` או `±hh:mm`) מנורמל ל-`Z` — קלט שכבר `Z`
 * חוזר זהה, כלומר הפונקציה אידמפוטנטית.
 * קלט שאינו ניתן לפרסינג מוחזר כמחרוזת כמות שהיא — המודול טהור ואינו רושם ללוג;
 * הרישום הוא באחריות הקורא (ראו `yemot.ts`).
 */
export function toUtcIso(value: unknown, timeZone: string = DEFAULT_TIMEZONE): string {
	const ts = parseServerDate(value, timeZone);
	if (!Number.isFinite(ts)) return String(value ?? '');
	return new Date(ts).toISOString();
}
