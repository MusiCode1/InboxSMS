import type { Message } from '$lib/types';
import type { WebhookProvider } from './types';
import { env } from '$env/dynamic/private';
import { apiLogger } from '../logger';

const DEFAULT_ALLOWED_IPS = '185.45.152.40,185.45.152.41,185.45.152.42,185.45.152.43';

function getAllowedIPs(): string[] {
    const raw = env.ZADARMA_ALLOWED_IPS || DEFAULT_ALLOWED_IPS;
    return raw.split(',').map((ip) => ip.trim());
}

export class ZadarmaProvider implements WebhookProvider {
    readonly name = 'zadarma';

    async fetchMessages(): Promise<Message[]> {
        // זדרמה עובד רק ב-push (webhook), אין API לשליפת הודעות
        return [];
    }

    async handleEcho(request: Request): Promise<Response | null> {
        const formData = await request.clone().formData();
        const zdEcho = formData.get('zd_echo');
        if (zdEcho) {
            apiLogger.debug('Zadarma: zd_echo validation');
            return new Response(zdEcho.toString());
        }
        return null;
    }

    async verifyWebhook(request: Request, clientIP: string): Promise<boolean> {
        // בדיקת IP - בודק גם X-Forwarded-For (מאחורי proxy/ngrok)
        const forwardedFor = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
        const effectiveIP = forwardedFor || clientIP;
        const allowedIPs = getAllowedIPs();
        if (allowedIPs.length > 0 && !allowedIPs.includes(effectiveIP)) {
            apiLogger.warn({ ip: effectiveIP, clientIP }, 'Zadarma: IP לא מורשה');
            return false;
        }

        apiLogger.debug({ ip: effectiveIP }, 'Zadarma: IP מאומת');
        return true;
    }

    async parseWebhook(request: Request): Promise<Message | null> {

        const formData = await request.clone().formData();
        const event = formData.get('event')?.toString();
        const headers = Object.fromEntries(request.headers.entries());

        const logError = async (error: unknown) => {

            const body = Object.fromEntries(formData);

            apiLogger.error('Zadarma: שגיאה בפרסור webhook', {
                error: error instanceof Error ? error.message : 'unknown error',
                headers,
                body
            });
        }

        if (event !== 'SMS') {
            apiLogger.debug({ event }, 'Zadarma: אירוע שאינו SMS, מתעלם');
            return null;
        }

        // הנתונים מגיעים בתוך שדה result כ-JSON string
        const resultRaw = formData.get('result')?.toString();
        if (!resultRaw) {
            apiLogger.warn('Zadarma: חסר שדה result');
            await logError('חסר שדה result');
            return null;
        }

        const result = JSON.parse(resultRaw);
        const text = result.text || '';
        const callerId = result.caller_id || '';
        const callerDid = result.caller_did || '';

        if (!callerId) {
            apiLogger.warn('Zadarma: חסר caller_id');
            await logError('חסר caller_id');
            return null;
        }

        apiLogger.info({ callerId, callerDid }, 'Zadarma: הודעת SMS חדשה');

        return {
            message: text,
            source: callerId,
            destination: callerDid,
            receive_date: new Date().toISOString()
        };
    }
}
