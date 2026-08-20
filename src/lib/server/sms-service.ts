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

export interface ProviderError {
    provider: string;
    message: string;
}

/** מה שסבב-משיכה אחד הניב. `inserted` הוא הסכום על פני כל הספקים. */
export interface PullResult {
    inserted: number;
    errors: ProviderError[];
}

/** משיכה מכל הספקים ושמירה ל-D1. שגיאת ספק אינה מפילה את השאר — היא מוחזרת. */
export async function pullProviders(): Promise<PullResult> {
    const db = getDB();
    const errors: ProviderError[] = [];
    let inserted = 0;
    for (const provider of getProviders()) {
        try {
            const messages = await provider.fetchMessages();
            if (messages.length > 0) {
                const n = await db.insertMessages(messages, provider.name);
                inserted += n;
                // 🔴 שם השדה בלוג נשאר `inserted` והערך נשאר **פר-ספק** — זהה להיום.
                apiLogger.debug({ provider: provider.name, fetched: messages.length, inserted: n }, 'סנכרון הודעות');
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'unknown';
            apiLogger.error({ provider: provider.name, error: message }, 'שגיאה בשליפת הודעות מפרוביידר');
            errors.push({ provider: provider.name, message });
        }
    }
    return { inserted, errors };
}

export async function refreshMessages(): Promise<Message[]> {
    await pullProviders();
    const allMessages = await getDB().getAllMessages();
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

/**
 * קיבוץ לפי יעד. **אינווריאנט זוגיות**: מפתחות הדליים (שורות 73, 78) וההשמה אליהם
 * (שורה 98) חייבים לעבור את **אותו** מנרמל — `formatPhone`. החלפה של צד אחד בלבד
 * ב-`toLocalPhone`/`nationalNumber` תשבור את הקיבוץ **בשקט**: הודעות ייפלו לדלי חדש
 * במקום לדלי של המספר. להשוואת קלט-חיצוני-מול-מאוחסן יש `phoneMatches` — לא כאן.
 */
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
