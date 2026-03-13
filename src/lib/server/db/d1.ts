import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';

export class D1MessageStore implements MessageStore {
    constructor(private db: D1Database) {}

    async getAllMessages(): Promise<StoredMessage[]> {
        const { results } = await this.db
            .prepare('SELECT * FROM messages ORDER BY receive_date DESC')
            .all<StoredMessage>();
        return results;
    }

    async insertMessage(message: Message, provider: string): Promise<void> {
        await this.db
            .prepare(
                'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) VALUES (?, ?, ?, ?, ?)'
            )
            .bind(message.message, message.source, message.destination, message.receive_date, provider)
            .run();
    }

    async insertMessages(messages: Message[], provider: string): Promise<number> {
        if (messages.length === 0) return 0;

        const stmt = this.db.prepare(
            'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) VALUES (?, ?, ?, ?, ?)'
        );
        const batch = messages.map((m) =>
            stmt.bind(m.message, m.source, m.destination, m.receive_date, provider)
        );
        const results = await this.db.batch(batch);
        return results.filter((r) => r.meta.changes > 0).length;
    }
}
