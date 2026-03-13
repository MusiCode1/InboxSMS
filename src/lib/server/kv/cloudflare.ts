import type { KVStore } from './types';

export class CloudflareKV implements KVStore {
    private ns: KVNamespace;

    constructor(namespace: KVNamespace) {
        this.ns = namespace;
    }

    async get(key: string): Promise<string | null> {
        return await this.ns.get(key, 'text');
    }

    async set(key: string, value: string, ttl?: number): Promise<void> {
        const options = ttl ? { expirationTtl: ttl } : undefined;
        await this.ns.put(key, value, options);
    }

    async del(key: string): Promise<void> {
        await this.ns.delete(key);
    }
}
