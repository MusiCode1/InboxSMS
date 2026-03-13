import { Redis } from '@upstash/redis';
import type { KVStore } from './types';

export class RedisKV implements KVStore {
    private client: Redis;

    constructor() {
        this.client = new Redis({
            url: process.env.KV_REST_API_URL || '',
            token: process.env.KV_REST_API_TOKEN || ''
        });
    }

    async get(key: string): Promise<string | null> {
        const result = await this.client.get(key);
        if (result === null || result === undefined) return null;
        return typeof result === 'object' ? JSON.stringify(result) : String(result);
    }

    async set(key: string, value: string, ttl?: number): Promise<void> {
        if (ttl) {
            await this.client.set(key, value, { ex: ttl });
        } else {
            await this.client.set(key, value);
        }
    }

    async del(key: string): Promise<void> {
        await this.client.del(key);
    }
}
