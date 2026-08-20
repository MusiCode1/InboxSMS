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
