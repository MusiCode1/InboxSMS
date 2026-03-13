import { env } from '$env/dynamic/private';
import type { Message } from '$lib/types';
import type { SmsProvider } from './types';
import { apiLogger } from '../logger';

interface ApiResponse {
    responseStatus: string;
    message?: string;
}

interface LoginResponse extends ApiResponse {
    token?: string;
}

interface MessagesResponse extends ApiResponse {
    rows?: Message[];
}

const apiClient = {
    get url() { return env.API_URL || 'https://www.call2all.co.il/ym/api/'; },
    get username() { return env.API_USERNAME; },
    get password() { return env.API_PASSWORD; },

    async call<T extends ApiResponse, R>(
        endpoint: string,
        body: Record<string, unknown>,
        logPrefix: string,
        extractResult: (data: T) => R | undefined
    ): Promise<R> {
        apiLogger.debug(`שליחת בקשת ${logPrefix}`);
        const response = await fetch(`${this.url}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        try {
            const data: T = await response.json();
            apiLogger.debug({ status: data.responseStatus }, `תשובת שרת ל${logPrefix}`);

            if (!data || typeof data !== 'object') {
                throw new Error('תשובה לא תקינה מהשרת');
            }

            const result = extractResult(data);
            if (data.responseStatus === 'OK' && result !== undefined) {
                return result;
            }

            apiLogger.error({ error: data.message }, `שגיאה ב${logPrefix}`);
            throw new Error(data.message || `שגיאה ב${logPrefix}`);
        } catch (error) {
            apiLogger.error({ error: error instanceof Error ? error.message : 'unknown error' }, `שגיאה בעיבוד תשובת ${logPrefix}`);
            throw new Error(`שגיאה בעיבוד תשובת ${logPrefix}`);
        }
    },

    async login(): Promise<string> {
        apiLogger.warn('ניסיון התחברות עם שם משתמש וסיסמה (גיבוי)', { username: this.username });
        return this.call<LoginResponse, string>(
            'Login',
            { username: this.username, password: this.password },
            'התחברות',
            (data) => {
                if (data.token) {
                    apiLogger.debug('התקבל טוקן חדש');
                    return data.token;
                }
                apiLogger.error('לא התקבל טוקן בתשובת השרת');
                throw new Error('לא התקבל טוקן בתשובת השרת');
            }
        );
    },

    async getMessages(token: string): Promise<Message[]> {
        return this.call<MessagesResponse, Message[]>(
            'GetIncomingSms',
            { token, limit: 100 },
            'קבלת הודעות',
            (data) => {
                if (Array.isArray(data.rows)) {
                    return data.rows;
                }
                apiLogger.debug('לא התקבלו הודעות מהשרת');
                return [];
            }
        );
    }
};

async function getApiToken(): Promise<string> {
    const apiKey = env.YEMOT_API_KEY;
    if (apiKey) {
        apiLogger.debug('שימוש ב-API key קבוע');
        return apiKey;
    }

    apiLogger.warn('YEMOT_API_KEY לא מוגדר, נופל לחיבור עם שם משתמש וסיסמה');
    return apiClient.login();
}

export class YemotProvider implements SmsProvider {
    readonly name = 'yemot';

    async fetchMessages(): Promise<Message[]> {
        apiLogger.debug('Yemot: שליפת הודעות');
        const token = await getApiToken();
        const messages = await apiClient.getMessages(token);
        apiLogger.debug({ count: messages.length }, 'Yemot: התקבלו הודעות');
        return messages;
    }
}
