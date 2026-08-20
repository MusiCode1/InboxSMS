/**
 * נרמול והשוואה של מספרי טלפון ישראליים.
 *
 * מודול טהור: אין כאן שום ייבוא מ-SvelteKit (`$lib`, `$env`) ולא מ-Node,
 * ולכן הוא נטען גם בשרת, גם בדפדפן, וגם ישירות ב-`node --test`.
 *
 * הרקע: call2all מחזיר `dest`/`phone` בפורמט בינלאומי (`972501234567`,
 * ולפי התיעוד אפילו כמספר ולא כמחרוזת), בעוד שמשתמשים וקבצי הגדרות כותבים
 * פורמט מקומי (`0501234567`). השוואה ישירה בין השניים תמיד נכשלת בגלל
 * האפס המוביל, ולכן כל השוואה עוברת דרך `nationalNumber`.
 */

/** קידומת ישראל. */
export const COUNTRY_CODE = '972';

/** אורך מינימלי לסיומת חלקית, כדי ש-`dest=22` לא יתפוס חצי מהתיבה. */
const MIN_SUFFIX_LEN = 6;

/** מסיר כל תו שאינו ספרה. עמיד לערך מספרי, `null` ו-`undefined`. */
export function digitsOnly(value: unknown): string {
	return String(value ?? '').replace(/\D/g, '');
}

/**
 * "מספר לאומי מובהק" — בלי קידומת מדינה ובלי אפס מוביל.
 * `972559661922`, `0559661922`, `+972-55-966-1922` → `559661922`.
 *
 * זו הצורה הקנונית שכל השוואה עוברת דרכה.
 */
export function nationalNumber(value: unknown): string {
	let d = digitsOnly(value);
	if (d.startsWith(COUNTRY_CODE)) d = d.slice(COUNTRY_CODE.length);
	return d.replace(/^0+/, '');
}

/** פורמט מקומי: `0559661922`. מחזיר `''` אם אין ספרות. */
export function toLocalPhone(value: unknown): string {
	const n = nationalNumber(value);
	return n ? `0${n}` : '';
}

/** פורמט בינלאומי: `972559661922`. מחזיר `''` אם אין ספרות. */
export function toInternationalPhone(value: unknown): string {
	const n = nationalNumber(value);
	return n ? `${COUNTRY_CODE}${n}` : '';
}

/**
 * האם שני מספרים הם אותו מספר, בלי תלות בפורמט של אף אחד מהם.
 *
 * `query` מתקבל בצורה גולמית ומנורמל כאן — כך שאי אפשר לשכוח לנרמל אותו
 * בצד הקורא, וזה בדיוק הבאג שהיה בפילטר `sender`.
 */
export function phoneMatches(candidate: unknown, query: unknown): boolean {
	const target = nationalNumber(candidate);
	const q = nationalNumber(query);
	if (!target || !q) return false;
	if (target === q) return true;
	return q.length >= MIN_SUFFIX_LEN && target.endsWith(q);
}

/** האם המחרוזת נראית כמו מספר טלפון ולא כמו טקסט חופשי. */
export function looksLikePhone(value: unknown): boolean {
	return nationalNumber(value).length >= MIN_SUFFIX_LEN;
}
