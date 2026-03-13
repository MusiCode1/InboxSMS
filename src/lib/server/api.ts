import { env } from '$env/dynamic/private';
import type { LoginResponse, MessagesResponse, Message } from '$lib/types';
import { apiLogger } from './logger';

interface ApiResponse {
    responseStatus: string;
    message?: string;
}

// אובייקט לטיפול בקריאות API
const apiClient = {
    url: env.API_URL || 'https://www.call2all.co.il/ym/api/',
    username: env.API_USERNAME,
    password: env.API_PASSWORD,

    async call<T extends ApiResponse, R>(
        endpoint: string,
        body: Record<string, unknown>,
        logPrefix: string,
        extractResult: (data: T) => R | undefined
    ): Promise<R> {
        apiLogger.debug(`שליחת בקשת ${logPrefix}`);
        const response = await fetch(`${this.url}${endpoint}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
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

    // גיבוי: התחברות עם שם משתמש וסיסמה
    async login(): Promise<string> {
        apiLogger.warn('ניסיון התחברות עם שם משתמש וסיסמה (גיבוי)', { username: this.username });
        return this.call<LoginResponse, string>(
            'Login',
            {
                username: this.username,
                password: this.password
            },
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
            {
                token,
                limit: 100
            },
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

/**
 * מחזיר טוקן API.
 * ראשי: YEMOT_API_KEY מה-env (מפתח קבוע).
 * גיבוי: התחברות עם username/password.
 */
export async function getApiToken(): Promise<string> {
    apiLogger.debug('env:', { env })
    const apiKey = env.YEMOT_API_KEY;
    if (apiKey) {
        apiLogger.debug('שימוש ב-API key קבוע');
        return apiKey;
    }

    apiLogger.warn('YEMOT_API_KEY לא מוגדר, נופל לחיבור עם שם משתמש וסיסמה');
    return apiClient.login();
}

/**
 * שליפת הודעות מה-API (כולל קבלת טוקן).
 */
export async function fetchMessages(): Promise<Message[]> {
    const token = await getApiToken();
    return apiClient.getMessages(token);
}
