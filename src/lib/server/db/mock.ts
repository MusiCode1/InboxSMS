import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';

export class MockDB implements MessageStore {
    private messages: StoredMessage[] = [];
    private seen = new Set<string>();
    private nextId = 1;

    private key(source: string, receive_date: string, provider: string): string {
        return `${source}|${receive_date}|${provider}`;
    }

    async getAllMessages(): Promise<StoredMessage[]> {
        return [...this.messages].sort(
            (a, b) => b.receive_date.localeCompare(a.receive_date)
        );
    }

    async insertMessage(message: Message, provider: string): Promise<void> {
        const k = this.key(message.source, message.receive_date, provider);
        if (this.seen.has(k)) return;

        this.seen.add(k);
        this.messages.push({
            ...message,
            id: this.nextId++,
            provider,
            created_at: new Date().toISOString()
        });
    }

    async insertMessages(messages: Message[], provider: string): Promise<number> {
        let inserted = 0;
        for (const msg of messages) {
            const k = this.key(msg.source, msg.receive_date, provider);
            if (!this.seen.has(k)) {
                await this.insertMessage(msg, provider);
                inserted++;
            }
        }
        return inserted;
    }
}
