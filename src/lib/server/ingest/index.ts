import { env } from '$env/dynamic/private';
import { apiLogger } from '../logger';
import type { PullResult } from '$lib/ingest/types';

/**
 * צד Pages של ה-Service Binding. אותה תבנית כמו `initDB`/`initKV`
 * (`db/index.ts`, `kv/index.ts`) — אתחול-פעם-אחת + singleton מודולי.
 *
 * 🔴 רק מה שאנחנו קוראים לו: **לא** `fetch(request)` — `env.INGEST.fetch(new
 * Request(...))` נכשל ב-dev (`ERR_INVALID_URL`, עובדה 7). תמיד `(url, init)`.
 */
export interface IngestBinding {
	fetch(input: string, init?: RequestInit): Promise<Response>;
}

let binding: IngestBinding | null = null;

function isIngestBinding(
	platform?: App.Platform
): platform is App.Platform & { env: { INGEST: IngestBinding } } {
	return !!(platform?.env as Record<string, unknown> | undefined)?.INGEST;
}

export function initIngest(platform?: App.Platform): void {
	if (binding) return;
	if (isIngestBinding(platform)) {
		apiLogger.debug('Ingest: נמצא Service Binding ל-Worker');
		binding = (platform.env as Record<string, unknown>).INGEST as IngestBinding;
		return;
	}
	// ⚠️ לא זורק. אין binding ⇒ הרענון החי מנוטרל, אבל הממשק ממשיך להציג מ-D1
	// (פקודת-המשימה §8ב: "אם ה-Worker נופל — הממשק ממשיך להציג").
	apiLogger.warn('Ingest: אין Service Binding — רענון חי מנוטרל, הממשק ממשיך להציג מ-D1');
}

export function getIngest(): IngestBinding | null {
	return binding;
}

/** Host פנימי בלבד — לעולם לא יוצא מה-binding. דרוש כי `fetch` מצפה ל-URL מלא. */
const INTERNAL_BASE = 'http://ingest.internal';

function authHeaders(): HeadersInit {
	const key = env.API_KEY;
	return key ? { Authorization: `Bearer ${key}` } : {};
}

/** אינה זורקת. כישלון = ערך-נפילה + לוג. */
export async function ingestSync(): Promise<PullResult> {
	const ingest = getIngest();
	if (!ingest) {
		apiLogger.warn('Ingest: pullProviders ללא binding — מדלג');
		return { inserted: 0, errors: [{ provider: 'ingest', message: 'no binding' }] };
	}
	try {
		const res = await ingest.fetch(`${INTERNAL_BASE}/internal/sync`, {
			method: 'POST',
			headers: authHeaders()
		});
		if (!res.ok) {
			apiLogger.warn({ status: res.status }, 'Ingest: /internal/sync החזיר סטטוס לא תקין');
			return { inserted: 0, errors: [{ provider: 'ingest', message: `status ${res.status}` }] };
		}
		return (await res.json()) as PullResult;
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unknown';
		apiLogger.error({ error: message }, 'Ingest: /internal/sync נכשל');
		return { inserted: 0, errors: [{ provider: 'ingest', message }] };
	}
}

/**
 * אינה זורקת. כישלון = ערך-נפילה + לוג.
 *
 * `ok` מבדיל «הקליטה ענתה, ואין לה מספרים» מ-«הקליטה לא ענתה בכלל» — בלי זה
 * שני המצבים נראים זהים (`numbers: []`), וצרכן ה-API לא יכול להבדיל «אין
 * מספרים» מ-«התשתית למטה» (כלב, בדיקת-שלב אחרי קומיט 4, ממצא 2).
 */
export async function ingestNumbers(): Promise<{
	ok: boolean;
	phoneNumber?: string;
	numbers: string[];
}> {
	const ingest = getIngest();
	if (!ingest) {
		apiLogger.warn('Ingest: getAvailablePhoneNumbers ללא binding — מדלג');
		return { ok: false, numbers: [] };
	}
	try {
		const res = await ingest.fetch(`${INTERNAL_BASE}/internal/numbers`, {
			method: 'GET',
			headers: authHeaders()
		});
		if (!res.ok) {
			apiLogger.warn({ status: res.status }, 'Ingest: /internal/numbers החזיר סטטוס לא תקין');
			return { ok: false, numbers: [] };
		}
		const body = (await res.json()) as { phoneNumber?: string; numbers: string[] };
		return { ok: true, ...body };
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unknown';
		apiLogger.error({ error: message }, 'Ingest: /internal/numbers נכשל');
		return { ok: false, numbers: [] };
	}
}

/**
 * אינה זורקת. `null` = אין binding בכלל — הקורא (route) מחליט מה לעשות
 * (לעולם לא 500, ראו `+server.ts`).
 */
export async function ingestWebhook(args: {
	provider: string;
	method: string;
	search: string;
	headers: Headers;
	clientIp: string;
	body: ArrayBuffer | null;
}): Promise<Response | null> {
	const ingest = getIngest();
	if (!ingest) return null;

	// הספקים (זדרמה/ימות) לא שולחים cookie/authorization — אלה שייכים לסשן
	// הדפדפן של המשתמשת, ואין ל-Worker בהן צורך (כלב, בדיקת-שלב, ממצא 8).
	const headers = new Headers(args.headers);
	headers.delete('cookie');
	headers.delete('authorization');
	// content-length/transfer-encoding מתארות את הגוף שהמקור שלח, לא את הגוף
	// ש-`args.body` מכיל בפועל — כשהשניים אינם תואמים undici זורק ("Request
	// body length does not match content-length header"), ה-Worker לא רואה
	// כלום, וההודעה נבלעת עם 200 (כלב, אימות-סוף-סלייס, ממצא 1). אלה כותרות
	// של שכבת-ההעברה; fetch יקבע אותן מחדש נכון לפי הגוף שנשלח בפועל.
	headers.delete('content-length');
	headers.delete('transfer-encoding');
	headers.set('CF-Connecting-IP', args.clientIp);

	try {
		const raw = await ingest.fetch(
			`${INTERNAL_BASE}/api/webhook/${encodeURIComponent(args.provider)}${args.search}`,
			{
				method: args.method,
				headers,
				body: args.body ?? undefined
			}
		);
		// 🔴 ה-Response שחוזר מה-binding אינו מזוהה ע"י `instanceof Response` של
		// SvelteKit ("handler should return a Response object") — realm אחר
		// (workerd, לא Node). בונים מופע-Response מקומי מהתוכן והסטטוס.
		const bodyBuffer = await raw.arrayBuffer();
		return new Response(bodyBuffer, {
			status: raw.status,
			statusText: raw.statusText,
			headers: raw.headers
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unknown';
		apiLogger.error({ error: message, provider: args.provider }, 'Ingest: פרוקסי webhook נכשל');
		return null;
	}
}
