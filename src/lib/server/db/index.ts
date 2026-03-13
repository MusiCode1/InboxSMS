import { dev } from '$app/environment';
import { dbLogger } from '../logger';
import type { MessageStore } from './types';

export type { MessageStore } from './types';

let store: MessageStore | null = null;

function isCloudflareD1(platform?: App.Platform): platform is App.Platform & { env: { SMS_DB: D1Database } } {
    return !!(platform?.env as Record<string, unknown>)?.SMS_DB;
}

export async function initDB(platform?: App.Platform): Promise<void> {
    if (store) return;

    if (isCloudflareD1(platform)) {
        dbLogger.debug('DB: שימוש ב-Cloudflare D1');
        const { D1MessageStore } = await import('./d1');
        store = new D1MessageStore((platform.env as Record<string, unknown>).SMS_DB as D1Database);
        return;
    }

    if (dev) {
        dbLogger.debug('DB: שימוש ב-MockDB (סביבת פיתוח)');
        const { MockDB } = await import('./mock');
        store = new MockDB();
        return;
    }

    throw new Error('DB: לא זוהתה סביבת ריצה (Cloudflare/dev)');
}

export function getDB(): MessageStore {
    if (!store) {
        throw new Error('DB not initialized. Call initDB() first.');
    }
    return store;
}
