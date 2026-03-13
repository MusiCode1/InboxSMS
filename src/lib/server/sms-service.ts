import { env } from '$env/dynamic/private';
import { createSession, deleteSession } from './session';
import { apiLogger, authLogger } from './logger';
import { getDB } from './db';
import { getProviders } from './providers';
import { fetchDirectNumbers } from './providers/zadarma';
import { formatPhone } from '$lib/utils/phone';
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

    const messages = await refreshMessages();
    authLogger.info({ username }, 'התחברות הושלמה בהצלחה');

    return { success: true, sessionId, messages };
}

export async function logoutClient(sessionId: string): Promise<void> {
    authLogger.info({ sessionId }, 'התחלת תהליך התנתקות');
    await deleteSession(sessionId);
    authLogger.info({ sessionId }, 'התנתקות הושלמה');
}

export async function refreshMessages(): Promise<Message[]> {
    const db = getDB();
    const providers = getProviders();

    // שליפה מכל הפרוביידרים ושמירה ל-D1
    for (const provider of providers) {
        try {
            const messages = await provider.fetchMessages();
            if (messages.length > 0) {
                const inserted = await db.insertMessages(messages, provider.name);
                apiLogger.debug({ provider: provider.name, fetched: messages.length, inserted }, 'סנכרון הודעות');
            }
        } catch (error) {
            apiLogger.error({ provider: provider.name, error: error instanceof Error ? error.message : 'unknown' }, 'שגיאה בשליפת הודעות מפרוביידר');
        }
    }

    // קריאה מ-D1
    const allMessages = await db.getAllMessages();
    apiLogger.debug({ count: allMessages.length }, 'התקבלו הודעות מ-D1');
    return allMessages;
}

export function getPhoneNumber(): string | undefined {
    return env.API_USERNAME;
}

export async function getAvailablePhoneNumbers(): Promise<string[]> {
    const phones: string[] = [];

    // מספר ימות
    const yemotPhone = env.API_USERNAME;
    if (yemotPhone) phones.push(formatPhone(yemotPhone));

    // מספרי זדרמה
    const zadarmaNumbers = await fetchDirectNumbers();
    for (const num of zadarmaNumbers) {
        const formatted = formatPhone(num);
        if (!phones.includes(formatted)) phones.push(formatted);
    }

    return phones;
}

export function groupMessagesByPhone(
    messages: Message[],
    phoneNumbers: string[]
): Record<string, Message[]> {
    const grouped: Record<string, Message[]> = {};

    // אתחול כל המספרים הידועים עם מערך ריק
    for (const phone of phoneNumbers) {
        grouped[phone] = [];
    }

    // קיבוץ הודעות לפי destination מנורמל
    for (const msg of messages) {
        const dest = formatPhone(msg.destination);
        if (!grouped[dest]) grouped[dest] = [];
        grouped[dest].push(msg);
    }

    return grouped;
}
