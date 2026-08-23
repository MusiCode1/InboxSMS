import { env } from '$env/dynamic/private';
import { createSession, deleteSession } from './session';
import { apiLogger, authLogger } from './logger';
import { getDB } from './db';
import { ingestSync, ingestNumbers } from './ingest';
import { formatPhone } from '$lib/utils/phone';
import type { Message } from '$lib/types';
import type { ProviderError, PullResult } from '$lib/ingest/types';
export type { ProviderError, PullResult };

export interface AuthResult {
	success: boolean;
	error?: string;
	sessionId?: string;
	messages?: Message[];
}

export async function authenticateClient(username: string, password: string): Promise<AuthResult> {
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

/**
 * משיכה מכל הספקים ושמירה ל-D1. שגיאת ספק אינה מפילה את השאר — היא מוחזרת.
 *
 * החתימה והטיפוס זהים להיום; המימוש עבר ל-Worker דרך ה-Service Binding
 * (`ingestSync`) — קומיט 4 של ingest-worker.
 */
export async function pullProviders(): Promise<PullResult> {
	return ingestSync();
}

export async function refreshMessages(): Promise<Message[]> {
	await pullProviders();
	const allMessages = await getDB().getAllMessages();
	apiLogger.debug({ count: allMessages.length }, 'התקבלו הודעות מ-D1');
	return allMessages;
}

/**
 * 🔴 אינה קוראת יותר ל-`env.API_USERNAME` ישירות — מגיעה מ-`ingestNumbers()`
 * (הצד היחיד שנוגע באישורי-הספקים). כישלון ⇒ `undefined` ⇒ הדף מציג בלי
 * המספר. `env.API_USERNAME` **לא** עובר ל-Worker כ"אישור" — הוא רק
 * מספר-הטלפון של החשבון, מוצג ממילא בממשק (§9 ש"פ 8 בבריף).
 */
export async function getPhoneNumber(): Promise<string | undefined> {
	return (await ingestNumbers()).phoneNumber;
}

export async function getAvailablePhoneNumbers(): Promise<string[]> {
	return (await ingestNumbers()).numbers;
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
