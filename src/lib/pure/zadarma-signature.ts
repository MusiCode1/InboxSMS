/**
 * בניית החתימה של Zadarma. מודול טהור — בלי SvelteKit ובלי env,
 * כדי שאפשר יהיה לייבא אותו ישירות ב-`node --test`.
 *
 * 🔴 האילוץ שהמודול הזה קיים בשבילו:
 * **הנתיב שנחתם חייב להיות זהה לנתיב שנשלח, כולל `/v1`.**
 * הקוד המקורי החזיק את `/v1` בתוך ה-base URL וחתם על `/direct_numbers/`
 * בלבד, בעוד שהבקשה יצאה ל-`/v1/direct_numbers/`. זדרמה חותמת על הנתיב
 * המלא, ולכן כל קריאה יוצאת החזירה `401 Not authorized` — מהקומיט הראשון,
 * ובשקט, כי `fetchDirectNumbers` בולעת את השגיאה ומחזירה [].
 */
import { createHash, createHmac } from 'node:crypto';

/** בסיס ה-API **בלי** גרסה — הגרסה היא חלק מהמתודה, כמו ב-SDK הרשמי. */
export const ZADARMA_API_BASE = 'https://api.zadarma.com';

/** `http_build_query` של PHP: רווח הוא `+` ולא `%20`. */
export function buildQuery(params: Record<string, string>): string {
	const sorted = Object.keys(params)
		.sort()
		.reduce<Record<string, string>>((o, k) => ((o[k] = params[k]), o), {});
	return new URLSearchParams(sorted).toString().replace(/%20/g, '+');
}

/**
 * `base64( hex( hmac_sha1( method + query + md5(query), secret ) ) )`
 * — ה-HMAC עובר ל-hex ורק אז ל-base64, בדיוק כמו ב-SDK הרשמי.
 */
export function signRequest(method: string, query: string, secret: string): string {
	const payload = method + query + createHash('md5').update(query).digest('hex');
	const hex = createHmac('sha1', secret).update(payload).digest('hex');
	return Buffer.from(hex).toString('base64');
}

export interface SignedRequest {
	url: string;
	authorization: string;
	/** המחרוזת שנחתמה — נחשפת כדי שהטסט יוכל לאמת שהיא נושאת את הנתיב המלא. */
	signedPayloadPrefix: string;
}

/**
 * בונה בקשה חתומה. `method` חייב לכלול את הגרסה, למשל `/v1/direct_numbers/`.
 */
export function buildSignedRequest(
	method: string,
	params: Record<string, string>,
	key: string,
	secret: string,
	base: string = ZADARMA_API_BASE
): SignedRequest {
	if (!method.startsWith('/v1/')) {
		throw new Error(`Zadarma method must include the API version: got "${method}"`);
	}
	const query = buildQuery({ ...params, format: 'json' });
	return {
		url: `${base}${method}?${query}`,
		authorization: `${key}:${signRequest(method, query, secret)}`,
		signedPayloadPrefix: method + query
	};
}
