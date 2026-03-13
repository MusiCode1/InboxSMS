import { env } from '$env/dynamic/private';
import { fetchMessages } from './api';
import { createSession, deleteSession } from './session';
import { apiLogger, authLogger } from './logger';
import type { Message } from '$lib/types';

export interface AuthResult {
    success: boolean;
    error?: string;
    sessionId?: string;
    messages?: Message[];
}

export async function authenticateClient(
    username: string,
    password: string
): Promise<AuthResult> {
    if (username !== env.CLIENT_USERNAME || password !== env.CLIENT_PASSWORD) {
        authLogger.warn({ username }, 'פרטי התחברות שגויים');
        return { success: false, error: 'שם משתמש או סיסמה שגויים' };
    }

    authLogger.info({ username }, 'פרטי התחברות תקינים, יוצר סשן');
    const sessionId = await createSession(username);

    apiLogger.debug('מתחבר ל-API לאחר התחברות משתמש');
    const messages = await fetchMessages();
    authLogger.info({ username }, 'התחברות הושלמה בהצלחה');

    return { success: true, sessionId, messages };
}

export async function logoutClient(sessionId: string): Promise<void> {
    authLogger.info({ sessionId }, 'התחלת תהליך התנתקות');
    await deleteSession(sessionId);
    authLogger.info({ sessionId }, 'התנתקות הושלמה');
}

export async function refreshMessages(): Promise<Message[]> {
    apiLogger.debug('מתחבר ל-API לקבלת הודעות');
    const messages = await fetchMessages();
    apiLogger.debug({ count: messages.length }, 'התקבלו הודעות');
    return messages;
}

export function getPhoneNumber(): string | undefined {
    return env.API_USERNAME;
}
