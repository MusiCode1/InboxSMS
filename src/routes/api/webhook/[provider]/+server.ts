import type { RequestHandler } from './$types';
import { apiLogger } from '$lib/server/logger';
import { isDebugOn } from '$lib/pure/debugFlags';
import { env } from '$env/dynamic/private';
import { ingestWebhook } from '$lib/server/ingest';

/**
 * פרוקסי שקוף ל-Worker "sms-inbox-ingest" (קומיט 4 של ingest-worker).
 * הראוט הזה נשאר עד שכתובת ה-webhook בממשק זדרמה תוחלף (פעולת משתמשת) —
 * תאימות-אחורה, פקודת-המשימה §3.3.
 *
 * 🔴 לעולם לא 500: מחזיר את הסטטוס של ה-Worker אם הוא < 500, אחרת 200.
 * אין binding / 5xx / חריגה ⇒ לוג WEBHOOK_FORWARD_FAILED עם הגוף הגולמי, ואז 200.
 */

// GET - פרוקסי שקוף (כולל zd_echo בשאילתה)
export const GET: RequestHandler = async ({ request, params, url, getClientAddress }) => {
	const response = await ingestWebhook({
		provider: params.provider,
		method: 'GET',
		search: url.search,
		headers: request.headers,
		clientIp: getClientAddress(),
		body: null
	});

	if (response && response.status < 500) return response;

	apiLogger.warn({ provider: params.provider, status: response?.status }, 'WEBHOOK_FORWARD_FAILED');
	// zd_echo הוא אימות-אנדפוינט טהור בפאנל של זדרמה — אינו דורש את ה-Worker,
	// ולכן לא צריך ליפול איתו (כלב, בדיקת-שלב, ממצא 6).
	const zdEcho = url.searchParams.get('zd_echo');
	if (zdEcho !== null) return new Response(zdEcho);
	return new Response('OK');
};

// POST - קבלת הודעות, מועברות ל-Worker
export const POST: RequestHandler = async ({ request, params, getClientAddress, url }) => {
	let bodyBuffer: ArrayBuffer;
	try {
		bodyBuffer = await request.arrayBuffer();
	} catch (e) {
		apiLogger.error(
			{ provider: params.provider, error: e instanceof Error ? e.message : 'unknown' },
			'webhook: לא ניתן לקרוא את גוף הבקשה'
		);
		return new Response('OK');
	}

	// 🔬 RAW — נקרא תמיד (הגוף דרוש גם למסלול-הכשל למטה), נרשם רק בדגל.
	// נשאר על Pages (סיכון 6 בבריף): הפרוב הזה בודק את לוג ה-proxy עצמו.
	if (isDebugOn(env.DEBUG_WEBHOOK_RAW)) {
		const rawText = new TextDecoder().decode(bodyBuffer);
		apiLogger.info(
			{
				provider: params.provider,
				method: request.method,
				url: request.url,
				cfRay: request.headers.get('cf-ray'),
				clientIP: getClientAddress(),
				headers: Object.fromEntries(request.headers.entries()),
				bodyLength: bodyBuffer.byteLength,
				body: rawText,
				receivedAt: new Date().toISOString()
			},
			'WEBHOOK_RAW'
		);
	}

	// 🔬 RETRYPROBE — 500 מאולץ. נשאר על Pages, מחוץ לכל try. כבוי כברירת מחדל.
	if (isDebugOn(env.DEBUG_RETRY_PROBE)) {
		const rawText = new TextDecoder().decode(bodyBuffer);
		if (rawText.includes('RETRYPROBE')) {
			apiLogger.info({ cfRay: request.headers.get('cf-ray') }, 'RETRYPROBE_500');
			return new Response('probe: forced failure', { status: 500 });
		}
	}

	const response = await ingestWebhook({
		provider: params.provider,
		method: 'POST',
		search: url.search,
		headers: request.headers,
		clientIp: getClientAddress(),
		body: bodyBuffer
	});

	if (response && response.status < 500) return response;

	// 🔴 500/אין binding/חריגה = הודעה שאבודה לתמיד: אין retry ואין API לשליפה
	// חוזרת. הגוף המלא נרשם בלי תלות בדגל — הוא הראיה היחידה שנשארת.
	const rawText = new TextDecoder().decode(bodyBuffer);
	apiLogger.error(
		{
			provider: params.provider,
			status: response?.status,
			body: rawText,
			clientIP: getClientAddress()
		},
		'WEBHOOK_FORWARD_FAILED'
	);
	return new Response('OK'); // ← לעולם לא 500
};
