import { dev } from '$app/environment';
import { redisLogger } from '../logger';
import type { KVStore } from './types';
import { MockKV } from './mock';

export type { KVStore } from './types';

let store: KVStore | null = null;

function isCloudflare(platform?: App.Platform): platform is App.Platform & { env: { SMS_INBOX: KVNamespace } } {
    return !!platform?.env?.SMS_INBOX;
}

function isVercel(): boolean {
    return !!process.env.VERCEL;
}

export async function initKV(platform?: App.Platform): Promise<void> {
    if (store) return;

    if (isCloudflare(platform)) {
        redisLogger.debug('KV: שימוש ב-Cloudflare KV');
        const { CloudflareKV } = await import('./cloudflare');
        store = new CloudflareKV(platform.env.SMS_INBOX);
        return;
    }

    if (isVercel()) {
        redisLogger.debug('KV: שימוש ב-Upstash Redis (Vercel)');
        const { RedisKV } = await import('./redis');
        store = new RedisKV();
        return;
    }

    if (dev) {
        redisLogger.debug('KV: שימוש ב-MockKV (סביבת פיתוח)');
        store = new MockKV();
        return;
    }

    throw new Error('KV: לא זוהתה סביבת ריצה (Cloudflare/Vercel/dev)');
}

export function getKV(): KVStore {
    if (!store) {
        throw new Error('KV store not initialized. Call initKV() first.');
    }
    return store;
}
