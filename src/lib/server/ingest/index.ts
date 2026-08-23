import { env } from '$env/dynamic/private';
import { apiLogger } from '../logger';
import type { PullResult } from '$lib/ingest/types';
import { INTERNAL_BASE, proxyWebhook } from '../../ingest/webhookProxy.ts';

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
 * (לעולם לא 500, ראו `+server.ts`). הלוגיקה הטהורה (סינון כותרות, קידוד
 * הספק, בניית ה-Response המקומי) עברה ל-`$lib/ingest/webhookProxy.ts` כדי
 * שאפשר יהיה לבדוק אותה ביוניט־טסט בלי `$env` (אביגיל, diff-review, ממצא 4).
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
	return proxyWebhook(ingest, args);
}
