import type { Message } from '$lib/types';
import type { IngestConfig } from './types.ts';
import { createHmac } from 'node:crypto';
import { buildSignedRequest } from '../pure/zadarma-signature.ts';
import { apiLogger } from '../server/logger.ts';

/**
 * חולץ מהמימוש הישן ב-`providers/` (השכבה שנמחקת בקומיט 4) בלי שינוי
 * התנהגות (קומיט 1 של ingest-worker). בלי `$env`/`$app` — נבנה גם ע"י
 * wrangler וגם ע"י vite.
 */

export const ZADARMA_DEFAULT_ALLOWED_IPS =
	'185.45.152.40,185.45.152.41,185.45.152.42,185.45.152.43';

const LOOPBACK_IPS = ['127.0.0.1', '::1'];

/**
 * `true` ⇒ הרשימה היא ערך-פיתוח, לא ערך-ייצור. ZADARMA_ALLOWED_IPS=127.0.0.1,::1
 * (הערך שבשימוש מקומי, `.env`) דוחה את כל מסירות זדרמה האמיתיות אם הוא יגיע
 * ל-Worker (אביגיל, diff-review, ממצא 2 🔴).
 */
export function hasLoopbackIP(ips: string[]): boolean {
	return ips.some((ip) => LOOPBACK_IPS.includes(ip));
}

function getAllowedIPs(cfg: IngestConfig): string[] {
	const raw = cfg.zadarmaAllowedIps || ZADARMA_DEFAULT_ALLOWED_IPS;
	const ips = raw.split(',').map((ip) => ip.trim());
	if (hasLoopbackIP(ips)) {
		// 🔴 אזהרה רועשת בכוונה — נכתבת בכל אימות webhook, לא רק פעם אחת. בפיתוח
		// זה רעש צפוי (ה-`.env` המקומי משתמש בדיוק בערך הזה); בייצור זו נורה
		// אדומה: כל מסירה מזדרמה עומדת להידחות ב-401 בלי 5xx ובלי שער שמאדים.
		apiLogger.warn(
			{ allowedIps: ips },
			'Zadarma: ZADARMA_ALLOWED_IPS מכיל loopback — זהו ערך-פיתוח. אם זו סביבת-ייצור, כל מסירה אמיתית תידחה'
		);
	}
	return ips;
}

function verifySignature(data: string, signature: string, secret: string): boolean {
	const expected = Buffer.from(createHmac('sha1', secret).update(data).digest('hex')).toString(
		'base64'
	);
	return expected === signature;
}

/** `method` חייב לכלול את הגרסה — ראו את ההערה ב-zadarma-signature.ts. */
async function zadarmaApiRequest(
	cfg: IngestConfig,
	method: string,
	params: Record<string, string> = {}
) {
	const key = cfg.zadarmaKey?.trim();
	const secret = cfg.zadarmaSecret?.trim();
	if (!key || !secret) {
		throw new Error('ZADARMA_KEY and ZADARMA_SECRET must be set');
	}

	const { url, authorization } = buildSignedRequest(method, params, key, secret);

	const response = await fetch(url, {
		method: 'GET',
		headers: { Authorization: authorization }
	});

	if (!response.ok) {
		const body = await response.text();
		throw new Error(`Zadarma API error: ${response.status} ${body}`);
	}
	return response.json() as Promise<Record<string, unknown>>;
}

/** `zd_echo` — אימות-אנדפוינט של זדרמה. מחזיר תשובה, או `null` אם אין echo. */
export function zadarmaEcho(form: FormData): Response | null {
	const zdEcho = form.get('zd_echo');
	if (zdEcho) {
		apiLogger.debug('Zadarma: zd_echo validation');
		return new Response(zdEcho.toString());
	}
	return null;
}

/**
 * IP + חתימת HMAC-SHA1 על שדה `result`. סינכרונית — אין בה IO.
 *
 * שומרת על ההתנהגות הקיימת מילה במילה, כולל מה שנראה כמו באג: בקשה **בלי**
 * כותרת `Signature` מתקבלת (רק ה-IP נבדק). אל תהדק — ראו הערת-הפתיחה בבריף.
 */
export function verifyZadarma(
	cfg: IngestConfig,
	args: {
		signature: string | null;
		result: string | null;
		clientIp: string | null;
		forwardedFor: string | null; // הכותרת הגולמית X-Forwarded-For
	},
	debugRaw?: boolean
): boolean {
	// קדימות ה-IP נשמרת כפי שהיא בקוד: X-Forwarded-For גובר, לא הפוך.
	const forwardedFor = args.forwardedFor?.split(',')[0]?.trim();
	const effectiveIP = forwardedFor || args.clientIp || '';
	const allowedIPs = getAllowedIPs(cfg);
	if (allowedIPs.length > 0 && !allowedIPs.includes(effectiveIP)) {
		apiLogger.warn({ ip: effectiveIP, clientIP: args.clientIp }, 'Zadarma: IP לא מורשה');
		return false;
	}

	const secret = cfg.zadarmaSecret?.trim();
	if (secret) {
		const result = args.result ?? undefined;
		const signature = args.signature ?? undefined;
		if (result && signature) {
			if (!verifySignature(result, signature, secret)) {
				apiLogger.warn('Zadarma: חתימה לא תקינה');
				return false;
			}
			apiLogger.debug('Zadarma: חתימה מאומתת');
			// 🔬 מדידה זמנית — האם החתימה שונה בין שתי הודעות זהות
			if (debugRaw) {
				apiLogger.info({ sig: signature, raw: result }, 'ZADARMA_PROBE_SIG');
			}
		}
	}

	apiLogger.debug({ ip: effectiveIP }, 'Zadarma: IP מאומת');
	return true;
}

export function parseZadarma(form: FormData, debugRaw?: boolean): Message | null {
	const event = form.get('event')?.toString();

	const logError = (error: unknown) => {
		const body = Object.fromEntries(form);
		apiLogger.error('Zadarma: שגיאה בפרסור webhook', {
			error: error instanceof Error ? error.message : 'unknown error',
			body
		});
	};

	if (event !== 'SMS') {
		apiLogger.debug({ event }, 'Zadarma: אירוע שאינו SMS, מתעלם');
		return null;
	}

	// הנתונים מגיעים בתוך שדה result כ-JSON string
	const resultRaw = form.get('result')?.toString();
	if (!resultRaw) {
		apiLogger.warn('Zadarma: חסר שדה result');
		logError('חסר שדה result');
		return null;
	}

	let result: { text?: string; caller_id?: string; caller_did?: string };
	try {
		result = JSON.parse(resultRaw);
	} catch (error) {
		apiLogger.warn('Zadarma: שדה result אינו JSON תקין');
		logError(error);
		return null; // → ה-route מחזיר 200, לא 500
	}
	// 🔬 מדידה זמנית — כל השדות שזדרמה שולחת בפועל
	if (debugRaw) {
		apiLogger.info(
			{
				fields: Object.keys(result),
				formFields: Array.from(form.keys()),
				raw: resultRaw
			},
			'ZADARMA_PROBE_PAYLOAD'
		);
	}

	const text = result.text || '';
	const callerId = result.caller_id || '';
	const callerDid = result.caller_did || '';

	if (!callerId) {
		apiLogger.warn('Zadarma: חסר caller_id');
		logError('חסר caller_id');
		return null;
	}

	apiLogger.info(
		{ callerId, callerDid, resultKeys: Object.keys(result) },
		'Zadarma: הודעת SMS חדשה'
	);

	return {
		message: text,
		source: callerId,
		destination: callerDid,
		receive_date: new Date().toISOString()
	};
}

/** מספרי ה-DID של זדרמה. שגיאה ⇒ לוג + `[]` (כמו היום). */
export async function fetchZadarmaNumbers(cfg: IngestConfig): Promise<string[]> {
	try {
		const data = await zadarmaApiRequest(cfg, '/v1/direct_numbers/');
		const info = data?.info;
		if (Array.isArray(info)) {
			return info.map((n: { number: string }) => n.number);
		}
		return [];
	} catch (error) {
		apiLogger.error(
			{ error: error instanceof Error ? error.message : 'unknown' },
			'Zadarma: שגיאה בשליפת מספרי טלפון'
		);
		return [];
	}
}
