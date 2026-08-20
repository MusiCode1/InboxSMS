import type { Message } from '$lib/types';
import type { WebhookProvider } from './types';
import { env } from '$env/dynamic/private';
import { apiLogger } from '../logger';
import { createHash, createHmac } from 'node:crypto';

const DEFAULT_ALLOWED_IPS = '185.45.152.40,185.45.152.41,185.45.152.42,185.45.152.43';
const ZADARMA_API_URL = 'https://api.zadarma.com/v1';

function getAllowedIPs(): string[] {
    const raw = env.ZADARMA_ALLOWED_IPS || DEFAULT_ALLOWED_IPS;
    return raw.split(',').map((ip) => ip.trim());
}

function verifySignature(data: string, signature: string, secret: string): boolean {
    const expected = Buffer.from(
        createHmac('sha1', secret).update(data).digest('hex')
    ).toString('base64');
    return expected === signature;
}

function signApiRequest(data: string, secret: string): string {
    const hex = createHmac('sha1', secret).update(data).digest('hex');
    return Buffer.from(hex).toString('base64');
}

function md5(data: string): string {
    return createHash('md5').update(data).digest('hex');
}

function httpBuildQuery(params: Record<string, string>): string {
    return new URLSearchParams(params).toString().replace(/%20/g, '+');
}

async function zadarmaApiRequest(method: string, params: Record<string, string> = {}) {
    const key = env.ZADARMA_KEY?.trim();
    const secret = env.ZADARMA_SECRET?.trim();
    if (!key || !secret) {
        throw new Error('ZADARMA_KEY and ZADARMA_SECRET must be set');
    }

    params.format = 'json';

    const sortedParams = Object.keys(params).sort().reduce((obj, k) => {
        obj[k] = params[k];
        return obj;
    }, {} as Record<string, string>);

    const paramsString = httpBuildQuery(sortedParams);
    const signatureString = method + paramsString + md5(paramsString);
    const signature = signApiRequest(signatureString, secret);

    const response = await fetch(`${ZADARMA_API_URL}${method}?${paramsString}`, {
        method: 'GET',
        headers: { 'Authorization': `${key}:${signature}` }
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Zadarma API error: ${response.status} ${body}`);
    }
    return response.json() as Promise<Record<string, unknown>>;
}

export async function fetchDirectNumbers(): Promise<string[]> {
    try {
        const data = await zadarmaApiRequest('/direct_numbers/');
        const info = data?.info;
        if (Array.isArray(info)) {
            return info.map((n: { number: string }) => n.number);
        }
        return [];
    } catch (error) {
        apiLogger.error({ error: error instanceof Error ? error.message : 'unknown' }, 'Zadarma: שגיאה בשליפת מספרי טלפון');
        return [];
    }
}

export class ZadarmaProvider implements WebhookProvider {
    readonly name = 'zadarma';

    async fetchMessages(): Promise<Message[]> {
        // זדרמה עובד רק ב-push (webhook), אין API לשליפת הודעות
        return [];
    }

    async handleEcho(form: FormData): Promise<Response | null> {
        const zdEcho = form.get('zd_echo');
        if (zdEcho) {
            apiLogger.debug('Zadarma: zd_echo validation');
            return new Response(zdEcho.toString());
        }
        return null;
    }

    async verifyWebhook(request: Request, clientIP: string, form: FormData): Promise<boolean> {
        // בדיקת IP - בודק גם X-Forwarded-For (מאחורי proxy/ngrok)
        const forwardedFor = request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim();
        const effectiveIP = forwardedFor || clientIP;
        const allowedIPs = getAllowedIPs();
        if (allowedIPs.length > 0 && !allowedIPs.includes(effectiveIP)) {
            apiLogger.warn({ ip: effectiveIP, clientIP }, 'Zadarma: IP לא מורשה');
            return false;
        }

        // אימות חתימה על שדה result
        const secret = env.ZADARMA_SECRET?.trim();
        if (secret) {
            const result = form.get('result')?.toString();
            const signature = request.headers.get('Signature');
            if (result && signature) {
                if (!verifySignature(result, signature, secret)) {
                    apiLogger.warn('Zadarma: חתימה לא תקינה');
                    return false;
                }
                apiLogger.debug('Zadarma: חתימה מאומתת');
            }
        }

        apiLogger.debug({ ip: effectiveIP }, 'Zadarma: IP מאומת');
        return true;
    }

    async parseWebhook(form: FormData): Promise<Message | null> {

        const event = form.get('event')?.toString();

        const logError = async (error: unknown) => {

            const body = Object.fromEntries(form);

            apiLogger.error('Zadarma: שגיאה בפרסור webhook', {
                error: error instanceof Error ? error.message : 'unknown error',
                body
            });
        }

        if (event !== 'SMS') {
            apiLogger.debug({ event }, 'Zadarma: אירוע שאינו SMS, מתעלם');
            return null;
        }

        // הנתונים מגיעים בתוך שדה result כ-JSON string
        const resultRaw = form.get('result')?.toString();
        if (!resultRaw) {
            apiLogger.warn('Zadarma: חסר שדה result');
            await logError('חסר שדה result');
            return null;
        }

        let result: { text?: string; caller_id?: string; caller_did?: string };
        try {
            result = JSON.parse(resultRaw);
        } catch (error) {
            apiLogger.warn('Zadarma: שדה result אינו JSON תקין');
            await logError(error);
            return null;              // → ה-route מחזיר 200, לא 500
        }
        const text = result.text || '';
        const callerId = result.caller_id || '';
        const callerDid = result.caller_did || '';

        if (!callerId) {
            apiLogger.warn('Zadarma: חסר caller_id');
            await logError('חסר caller_id');
            return null;
        }

        apiLogger.info({ callerId, callerDid, resultKeys: Object.keys(result) }, 'Zadarma: הודעת SMS חדשה');

        return {
            message: text,
            source: callerId,
            destination: callerDid,
            receive_date: new Date().toISOString()
        };
    }
}
