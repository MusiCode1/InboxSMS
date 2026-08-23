import { checkApiKey } from '../../../src/lib/pure/apiKey.ts';
import { isDebugOn } from '../../../src/lib/pure/debugFlags.ts';
import { apiLogger } from '../../../src/lib/server/logger.ts';
import { D1MessageStore } from '../../../src/lib/server/db/d1.ts';
import { pullAll, listNumbers, pullFailed } from '../../../src/lib/ingest/pull.ts';
import { zadarmaEcho, verifyZadarma, parseZadarma } from '../../../src/lib/ingest/zadarma.ts';
import { KNOWN_WEBHOOK_PROVIDERS, matchWebhookProvider } from '../../../src/lib/ingest/types.ts';
import type { IngestConfig } from '../../../src/lib/ingest/types.ts';

/**
 * Worker "sms-inbox-ingest" — הבעלים היחיד של אישורי-הספקים. `fetch()` מטפל
 * ב-webhook ובאנדפוינטים הפנימיים; `scheduled()` מושך מימות.
 */

export interface Env {
	SMS_DB: D1Database;
	API_KEY?: string;
	ZADARMA_KEY?: string;
	ZADARMA_SECRET?: string;
	ZADARMA_ALLOWED_IPS?: string;
	API_URL?: string;
	YEMOT_API_KEY?: string;
	API_USERNAME?: string;
	API_PASSWORD?: string;
	DEBUG_WEBHOOK_RAW?: string;
	DEBUG_RETRY_PROBE?: string;
}

const SOURCE = 'sms-inbox-ingest';

/** כל תגובה שיוצאת מה-Worker — כולל 401/400/404/500 — נושאת את הכותרת הזאת. */
function withSource(response: Response): Response {
	const headers = new Headers(response.headers);
	headers.set('X-Ingest-Worker', SOURCE);
	return new Response(response.body, {
		status: response.status,
		statusText: response.statusText,
		headers
	});
}

function json(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json' }
	});
}

/** המקום היחיד ב-Worker שנוגע ב-`env` של הספקים. */
function configFrom(env: Env): IngestConfig {
	return {
		zadarmaKey: env.ZADARMA_KEY,
		zadarmaSecret: env.ZADARMA_SECRET,
		zadarmaAllowedIps: env.ZADARMA_ALLOWED_IPS,
		yemotApiUrl: env.API_URL,
		yemotApiKey: env.YEMOT_API_KEY,
		yemotUsername: env.API_USERNAME,
		yemotPassword: env.API_PASSWORD
	};
}

/** 401 בלי מפתח, 503 כשהשרת עצמו לא מוגדר — אותה מדיניות כמו ב-Pages (`apiKeyAuth.ts`). */
function requireAuth(request: Request, env: Env): Response | null {
	const verdict = checkApiKey(
		env.API_KEY,
		request.headers.get('authorization'),
		request.headers.get('x-api-key')
	);
	if (verdict === 'unconfigured') {
		return new Response('API_KEY is not configured on the server', { status: 503 });
	}
	if (verdict === 'unauthorized') {
		return new Response('Unauthorized', { status: 401 });
	}
	return null;
}

async function handleInternalSync(request: Request, env: Env): Promise<Response> {
	const authFail = requireAuth(request, env);
	if (authFail) return authFail;
	const result = await pullAll(configFrom(env), new D1MessageStore(env.SMS_DB));
	return json(result);
}

async function handleInternalNumbers(request: Request, env: Env): Promise<Response> {
	const authFail = requireAuth(request, env);
	if (authFail) return authFail;
	const result = await listNumbers(configFrom(env));
	return json(result);
}

function isKnownWebhookProvider(provider: string): boolean {
	return (KNOWN_WEBHOOK_PROVIDERS as readonly string[]).includes(provider);
}

async function handleWebhookGet(request: Request, provider: string): Promise<Response> {
	if (!isKnownWebhookProvider(provider)) {
		return new Response('Not Found', { status: 404 });
	}
	const url = new URL(request.url);
	const zdEcho = url.searchParams.get('zd_echo');
	if (zdEcho) {
		apiLogger.debug({ provider }, 'webhook echo validation (GET)');
		return new Response(zdEcho);
	}
	return new Response('OK');
}

/**
 * זהה, שורה בשורה, לראוט הקיים ב-Pages (`api/webhook/[provider]/+server.ts`)
 * — RAW מאחורי דגל → RETRYPROBE מאחורי דגל (500 מכוון, מחוץ ל-try) →
 * formData() → echo → אימות → פרסור → insertMessage. חריגה כלשהי → 200,
 * לעולם לא 500 מלבד ה-RETRYPROBE המכוון.
 */
async function handleWebhookPost(request: Request, env: Env, provider: string): Promise<Response> {
	// 🔬 RAW — נקרא תמיד (הגוף דרוש גם למסלול-הכשל למטה), נרשם רק בדגל.
	let rawBody = '';
	try {
		rawBody = await request.clone().text();
	} catch (e) {
		rawBody = `<לא ניתן לקרוא: ${e instanceof Error ? e.message : 'unknown'}>`;
	}
	const clientIp = request.headers.get('cf-connecting-ip');
	const debugRaw = isDebugOn(env.DEBUG_WEBHOOK_RAW);
	if (debugRaw) {
		apiLogger.info(
			{
				provider,
				method: request.method,
				url: request.url,
				cfRay: request.headers.get('cf-ray'),
				clientIP: clientIp,
				headers: Object.fromEntries(request.headers.entries()),
				bodyLength: rawBody.length,
				body: rawBody,
				receivedAt: new Date().toISOString()
			},
			'WEBHOOK_RAW'
		);
	}

	// 🔬 RETRYPROBE — 500 מאולץ. מחוץ ל-try במכוון: זה 500 מכוון, ואסור
	// שה-catch יהפוך אותו ל-200. כבוי כברירת מחדל.
	if (isDebugOn(env.DEBUG_RETRY_PROBE) && rawBody.includes('RETRYPROBE')) {
		apiLogger.info({ cfRay: request.headers.get('cf-ray') }, 'RETRYPROBE_500');
		return new Response('probe: forced failure', { status: 500 });
	}

	try {
		if (!isKnownWebhookProvider(provider)) {
			return new Response('Not Found', { status: 404 });
		}

		let form: FormData;
		try {
			form = await request.formData();
		} catch {
			apiLogger.warn(
				{ provider, contentType: request.headers.get('content-type') },
				'webhook: גוף הבקשה אינו form-encoded'
			);
			return new Response('Bad Request: expected form-encoded body', { status: 400 });
		}

		// בדיקת echo (אימות endpoint)
		const echoResponse = zadarmaEcho(form);
		if (echoResponse) return echoResponse;

		// אימות (IP + חתימה)
		const valid = verifyZadarma(
			configFrom(env),
			{
				signature: request.headers.get('Signature'),
				result: form.get('result')?.toString() ?? null,
				clientIp, // ← מחליף את getClientAddress()
				forwardedFor: request.headers.get('x-forwarded-for') // ← גובר, כמו בקוד הקיים
			},
			debugRaw
		);
		if (!valid) {
			apiLogger.warn('webhook verification failed', { provider, clientIP: clientIp });
			return new Response('Unauthorized', { status: 401 });
		}

		// פרסור הודעה
		const message = parseZadarma(form, debugRaw);
		if (!message) {
			apiLogger.warn({ provider }, 'webhook received but no message parsed');
			return new Response('OK');
		}

		// שמירה ל-D1
		const store = new D1MessageStore(env.SMS_DB);
		await store.insertMessage(message, provider);
		apiLogger.info({ provider, source: message.source }, 'הודעת webhook נשמרה');

		return new Response('OK');
	} catch (error) {
		// 🔴 500 מה-webhook = הודעה שאבודה לתמיד: אין retry ואין API לשליפה חוזרת.
		// הגוף המלא נרשם בלי תלות בדגל — הוא הראיה היחידה שנשארת.
		apiLogger.error(
			{
				provider,
				error: error instanceof Error ? error.message : 'unknown',
				body: rawBody,
				clientIP: clientIp
			},
			'WEBHOOK_SAVE_FAILED'
		);
		return new Response('OK'); // ← לעולם לא 500
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/internal/sync' && request.method === 'POST') {
			return withSource(await handleInternalSync(request, env));
		}
		if (url.pathname === '/internal/numbers' && request.method === 'GET') {
			return withSource(await handleInternalNumbers(request, env));
		}

		const provider = matchWebhookProvider(url.pathname);
		if (provider !== null) {
			if (request.method === 'GET') {
				return withSource(await handleWebhookGet(request, provider));
			}
			if (request.method === 'POST') {
				return withSource(await handleWebhookPost(request, env, provider));
			}
		}

		return withSource(new Response('Not Found', { status: 404 }));
	},

	/**
	 * 🔴 `pullAll` בולעת שגיאת-ספק ומחזירה אותה כערך (`pull.ts`) — `scheduled()`
	 * אינו יכול "לתת לחריגה לעבור" כי אין חריגה. ולכן: תמיד מתעד את התוצאה
	 * (הראיה נשארת גם כשזורקים למטה), ואז זורק במפורש כש-`pullFailed()` אומרת
	 * שהקליטה מתה לגמרי — אף ספק לא הצליח להכניס שורה, ולפחות אחד זרק. זה מה
	 * שנותן ל-`/__scheduled` (עם `--test-scheduled`) את היכולת להיכשל ב-500:
	 * לא כי ההנדלר עצמו זרק חריגה בלתי-צפויה, אלא כי אנחנו בוחרים להפוך כשל-
	 * קליטה לכשל-cron גלוי, במקום "100% הצלחה" שקרי בלוח-המחוונים של Cloudflare
	 * (אביגיל, diff-review, ממצא 3 🔴).
	 */
	async scheduled(controller: ScheduledController, env: Env): Promise<void> {
		const result = await pullAll(configFrom(env), new D1MessageStore(env.SMS_DB));
		apiLogger.info(
			{ cron: controller.cron, inserted: result.inserted, errors: result.errors },
			'SCHEDULED_PULL'
		);
		if (pullFailed(result)) {
			throw new Error(`ingest: הקליטה נכשלה לגמרי — ${JSON.stringify(result.errors)}`);
		}
	}
};
