import type { Actions, PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { authenticateClient, logoutClient, refreshMessages, getPhoneNumber } from '$lib/server/sms-service';
import { authLogger, apiLogger } from '$lib/server/logger';

const cookieOpts = { path: '/', httpOnly: true, secure: !dev, sameSite: 'lax' as const };

function wantsJson(request: Request): boolean {
    return request.headers.get('accept')?.includes('application/json') ?? false;
}

export const load: PageServerLoad = async ({ locals, depends }) => {
    depends('app:auth');
    authLogger.debug({ authenticated: locals.authenticated }, 'טעינת דף');

    if (!locals.authenticated) {
        authLogger.debug('משתמש לא מחובר, מחזיר דף התחברות');
        return { messages: [], authenticated: false };
    }

    try {
        const messages = await refreshMessages();
        return { messages, authenticated: true, phoneNumber: getPhoneNumber() };
    } catch (error) {
        apiLogger.error({ error: error instanceof Error ? error.message : 'unknown error' }, 'שגיאה בטעינת הודעות');
        return { messages: [], authenticated: false, phoneNumber: getPhoneNumber() };
    }
};

export const actions: Actions = {
    login: async ({ cookies, request }) => {
        authLogger.info('התחלת תהליך התחברות');
        const data = await request.formData();
        const username = data.get('username')?.toString();
        const password = data.get('password')?.toString();

        if (!username || !password) {
            authLogger.warn('חסרים פרטי התחברות');
            return { success: false, error: 'נא להזין שם משתמש וסיסמה' };
        }

        try {
            const result = await authenticateClient(username, password);
            if (!result.success) {
                return { success: false, error: result.error };
            }

            cookies.set('session', result.sessionId!, cookieOpts);

            if (!wantsJson(request)) throw redirect(303, '/');
            return { success: true, messages: result.messages, authenticated: true };
        } catch (error) {
            if (error instanceof Response || (error as any)?.status === 303) throw error;
            authLogger.error({ error: error instanceof Error ? error.message : 'unknown error' }, 'שגיאה בהתחברות');
            return { success: false, error: error instanceof Error ? error.message : 'שגיאה בהתחברות' };
        }
    },

    logout: async ({ cookies, request }) => {
        const sessionId = cookies.get('session');

        try {
            if (sessionId) {
                await logoutClient(sessionId);
                cookies.delete('session', cookieOpts);
            }
        } catch (error) {
            authLogger.error({ error: error instanceof Error ? error.message : 'unknown error' }, 'שגיאה בהתנתקות');
        }

        if (!wantsJson(request)) throw redirect(303, '/');
        return { success: true };
    },

    refresh: async ({ locals, cookies, request }) => {
        apiLogger.debug('התחלת רענון הודעות');

        if (!locals.authenticated) {
            authLogger.warn('ניסיון רענון הודעות ללא חיבור');
            if (!wantsJson(request)) throw redirect(303, '/');
            return { success: false, error: 'לא מחובר' };
        }

        try {
            const messages = await refreshMessages();
            if (!wantsJson(request)) throw redirect(303, '/');
            return { success: true, messages };
        } catch (error) {
            apiLogger.error({ error: error instanceof Error ? error.message : 'unknown error' }, 'שגיאה ברענון הודעות');
            cookies.delete('session', cookieOpts);
            if (!wantsJson(request)) throw redirect(303, '/');
            return { success: false, error: error instanceof Error ? error.message : 'שגיאה בטעינת ההודעות' };
        }
    }
};
