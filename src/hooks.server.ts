import type { Handle } from '@sveltejs/kit';
import { validateSession } from '$lib/server/session';
import { initKV } from '$lib/server/kv';
import { initDB } from '$lib/server/db';
import { apiLogger } from '$lib/server/logger';

export const handle: Handle = async ({ event, resolve }) => {
    // אתחול KV store ו-DB לפי הסביבה
    await initKV(event.platform);
    await initDB(event.platform);

    // דילוג על בדיקת סשן ו-CSRF לנתיבי webhook
    if (event.url.pathname.startsWith('/api/webhook')) {
        event.locals.authenticated = false;
        return resolve(event);
    }

    // בדיקת CSRF ידנית לשאר הנתיבים (POST/PUT/DELETE)
    if (event.request.method !== 'GET') {
        const origin = event.request.headers.get('origin');
        if (origin && new URL(origin).origin !== event.url.origin) {
            return new Response('Forbidden', { status: 403 });
        }
    }

    // בדיקת סשן קיים
    const sessionId = event.cookies.get('session');
    apiLogger.debug({ sessionId, path: event.url.pathname }, 'בדיקת סשן בבקשה');

    // בדיקת תקינות הסשן
    const isValidSession = await validateSession(sessionId);
    apiLogger.debug({ sessionId, isValidSession, path: event.url.pathname }, 'תוצאת בדיקת סשן');

    // הוספת מצב האימות ל-locals
    event.locals.authenticated = isValidSession;

    const response = await resolve(event);
    
    apiLogger.debug({ 
        path: event.url.pathname,
        method: event.request.method,
        status: response.status
    }, 'סיום טיפול בבקשה');
    
    return response;
};
