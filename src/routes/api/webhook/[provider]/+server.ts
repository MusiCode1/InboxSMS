import type { RequestHandler } from './$types';
import { getWebhookProvider } from '$lib/server/providers';
import { getDB } from '$lib/server/db';
import { apiLogger } from '$lib/server/logger';
import { isDebugOn } from '$lib/pure/debugFlags';
import { env } from '$env/dynamic/private';

// GET - אימות endpoint (zd_echo)
export const GET: RequestHandler = async ({ url, params }) => {
    const provider = getWebhookProvider(params.provider);
    if (!provider) {
        return new Response('Not Found', { status: 404 });
    }

    const zdEcho = url.searchParams.get('zd_echo');
    if (zdEcho) {
        apiLogger.debug({ provider: params.provider }, 'webhook echo validation (GET)');
        return new Response(zdEcho);
    }

    return new Response('OK');
};

// POST - קבלת הודעות
export const POST: RequestHandler = async ({ request, params, getClientAddress }) => {
    // 🔬 RAW — נקרא תמיד (הגוף דרוש גם למסלול-הכשל למטה), נרשם רק בדגל.
    let rawBody = '';
    try {
        rawBody = await request.clone().text();
    } catch (e) {
        rawBody = `<לא ניתן לקרוא: ${e instanceof Error ? e.message : 'unknown'}>`;
    }
    if (isDebugOn(env.DEBUG_WEBHOOK_RAW)) {
        apiLogger.info(
            {
                provider: params.provider,
                method: request.method,
                url: request.url,
                cfRay: request.headers.get('cf-ray'),
                clientIP: getClientAddress(),
                headers: Object.fromEntries(request.headers.entries()),
                bodyLength: rawBody.length,
                body: rawBody,
                receivedAt: new Date().toISOString()
            },
            'WEBHOOK_RAW'
        );
    }

    // 🔬 RETRYPROBE — 500 מאולץ. **מחוץ ל-try** במכוון: זה 500 מכוון, ואסור
    // שה-catch יהפוך אותו ל-200. כבוי כברירת מחדל.
    if (isDebugOn(env.DEBUG_RETRY_PROBE) && rawBody.includes('RETRYPROBE')) {
        apiLogger.info({ cfRay: request.headers.get('cf-ray') }, 'RETRYPROBE_500');
        return new Response('probe: forced failure', { status: 500 });
    }

    try {
        const provider = getWebhookProvider(params.provider);
        if (!provider) {
            return new Response('Not Found', { status: 404 });
        }

        let form: FormData;
        try {
            form = await request.formData();
        } catch {
            apiLogger.warn(
                { provider: params.provider, contentType: request.headers.get('content-type') },
                'webhook: גוף הבקשה אינו form-encoded'
            );
            return new Response('Bad Request: expected form-encoded body', { status: 400 });
        }

        // בדיקת echo (אימות endpoint)
        const echoResponse = await provider.handleEcho(form);
        if (echoResponse) return echoResponse;

        // אימות (IP + חתימה)
        const clientIP = getClientAddress();
        const valid = await provider.verifyWebhook(request, clientIP, form);
        if (!valid) {
            apiLogger.warn('webhook verification failed', {
                provider: params.provider,
                clientIP
            });
            return new Response('Unauthorized', { status: 401 });
        }

        // פרסור הודעה
        const message = await provider.parseWebhook(form);
        if (!message) {
            apiLogger.warn({ provider: params.provider }, 'webhook received but no message parsed');
            return new Response('OK');
        }

        // שמירה ל-D1
        const db = getDB();
        await db.insertMessage(message, provider.name);
        apiLogger.info({ provider: provider.name, source: message.source }, 'הודעת webhook נשמרה');

        return new Response('OK');
    } catch (error) {
        // 🔴 500 מה-webhook = הודעה שאבודה לתמיד: אין retry ואין API לשליפה חוזרת
        // (פקודת-המשימה §8א). הגוף המלא נרשם **בלי תלות בדגל** — הוא הראיה היחידה
        // שנשארת מהודעה שלא נכנסה ל-D1.
        apiLogger.error({
            provider: params.provider,
            error: error instanceof Error ? error.message : 'unknown',
            body: rawBody,
            clientIP: getClientAddress()
        }, 'WEBHOOK_SAVE_FAILED');
        return new Response('OK');   // ← לעולם לא 500
    }
};
