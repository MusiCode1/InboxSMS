import type { RequestHandler } from './$types';
import { getWebhookProvider } from '$lib/server/providers';
import { getDB } from '$lib/server/db';
import { apiLogger } from '$lib/server/logger';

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
    // 🔬 RAW — נרשם ראשון, לפני כל בדיקה, כדי שגם בקשה שנדחית תיראה במלואה.
    let rawBody = '';
    try {
        rawBody = await request.clone().text();
    } catch (e) {
        rawBody = `<לא ניתן לקרוא: ${e instanceof Error ? e.message : 'unknown'}>`;
    }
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

    // 🔬 RETRYPROBE — הודעה מסומנת מקבלת 500 תמיד, לפני כל אחסון.
    // אם זדרמה עושה retry על כישלון, נראה מסירות נוספות באותו לוג.
    if (rawBody.includes('RETRYPROBE')) {
        apiLogger.info({ cfRay: request.headers.get('cf-ray') }, 'RETRYPROBE_500');
        return new Response('probe: forced failure', { status: 500 });
    }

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
};
