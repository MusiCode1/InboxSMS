import { checkApiKey } from '../../../src/lib/pure/apiKey.ts';
import { apiLogger } from '../../../src/lib/server/logger.ts';
import { D1MessageStore } from '../../../src/lib/server/db/d1.ts';
import { pullAll, listNumbers } from '../../../src/lib/ingest/pull.ts';
import type { IngestConfig } from '../../../src/lib/ingest/types.ts';

/**
 * Worker "sms-inbox-ingest" — הבעלים היחיד של אישורי-הספקים. `fetch()` מטפל
 * ב-webhook (קומיט 3) ובאנדפוינטים הפנימיים; `scheduled()` מושך מימות.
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

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/internal/sync' && request.method === 'POST') {
			return withSource(await handleInternalSync(request, env));
		}
		if (url.pathname === '/internal/numbers' && request.method === 'GET') {
			return withSource(await handleInternalNumbers(request, env));
		}

		// ה-webhook מגיע בקומיט 3.
		return withSource(new Response('Not Found', { status: 404 }));
	},

	/**
	 * אינו בולע חריגות — חריגה ב-cron היא אי-נוחות, לא אובדן, והשקיפות שווה
	 * יותר (וזה מה שנותן ל-`/__scheduled` (עם `--test-scheduled`) את היכולת
	 * להיכשל ב-500 כשההנדלר זורק).
	 */
	async scheduled(controller: ScheduledController, env: Env): Promise<void> {
		const result = await pullAll(configFrom(env), new D1MessageStore(env.SMS_DB));
		apiLogger.info(
			{ cron: controller.cron, inserted: result.inserted, errors: result.errors },
			'SCHEDULED_PULL'
		);
	}
};
