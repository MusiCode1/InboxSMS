import { v4 as uuidv4 } from 'uuid';
import { getKV } from './kv';
import { authLogger } from './logger';

export interface SessionData {
    userId: string;
    createdAt: number;
    expiresAt: number;
}

const SESSION_TTL = 24 * 60 * 60; // תוקף סשן - 24 שעות בשניות

export async function createSession(userId: string): Promise<string> {
    const sessionId = uuidv4();
    const now = Math.floor(Date.now() / 1000);

    const sessionData: SessionData = {
        userId,
        createdAt: now,
        expiresAt: now + SESSION_TTL
    };

    authLogger.info({ sessionId, userId }, 'יצירת סשן חדש');

    try {
        const kv = getKV();
        await kv.set(`session:${sessionId}`, JSON.stringify(sessionData), SESSION_TTL);
        return sessionId;
    } catch (error) {
        authLogger.error(error);
        throw error;
    }
}

export async function getSession(sessionId: string): Promise<SessionData | null> {
    authLogger.debug({ sessionId }, 'קבלת סשן');

    try {
        const kv = getKV();
        const data = await kv.get(`session:${sessionId}`);
        if (!data) {
            authLogger.debug('סשן לא נמצא');
            return null;
        }

        const session: SessionData = JSON.parse(data);
        const now = Math.floor(Date.now() / 1000);

        // בדיקה שהסשן מכיל את כל השדות הנדרשים
        if (!session || typeof session !== 'object' || !session.userId || !session.expiresAt) {
            authLogger.error({ sessionId }, 'נתוני סשן לא תקינים');
            await deleteSession(sessionId);
            return null;
        }

        // בדיקת תוקף הסשן
        if (session.expiresAt < now) {
            authLogger.debug({ sessionId }, 'סשן פג תוקף');
            await deleteSession(sessionId);
            return null;
        }

        authLogger.debug({ sessionId, userId: session.userId }, 'סשן תקין');
        return session;
    } catch (error) {
        authLogger.error({ error: error instanceof Error ? error.message : 'unknown error', sessionId }, 'שגיאה בקריאת נתוני סשן');
        return null;
    }
}

export async function deleteSession(sessionId: string): Promise<void> {
    authLogger.info({ sessionId }, 'מחיקת סשן');
    const kv = getKV();
    await kv.del(`session:${sessionId}`);
}

export async function validateSession(sessionId: string | undefined): Promise<boolean> {
    authLogger.debug({ sessionId }, 'בדיקת תקינות סשן');
    if (!sessionId) {
        authLogger.debug('אין מזהה סשן');
        return false;
    }
    const session = await getSession(sessionId);
    const isValid = session !== null;
    authLogger.debug({ sessionId, isValid }, 'תוצאת בדיקת סשן');
    return isValid;
}
