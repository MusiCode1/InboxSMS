import type { KVStore } from './types';

export class MockKV implements KVStore {
    private store = new Map<string, { value: string; expiresAt?: number }>();

    async get(key: string): Promise<string | null> {
        const entry = this.store.get(key);
        if (!entry) return null;

        if (entry.expiresAt && Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }

        return entry.value;
    }

    async set(key: string, value: string, ttl?: number): Promise<void> {
        this.store.set(key, {
            value,
            expiresAt: ttl ? Date.now() + ttl * 1000 : undefined
        });
    }

    async del(key: string): Promise<void> {
        this.store.delete(key);
    }
}
