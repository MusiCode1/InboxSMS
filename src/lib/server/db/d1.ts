import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';
import { DEDUP_COLUMNS, dedupCutoff, dedupTuple } from './dedup.ts';

export class D1MessageStore implements MessageStore {
    private db: D1Database;
    constructor(db: D1Database) { this.db = db; }

    async getAllMessages(): Promise<StoredMessage[]> {
        const { results } = await this.db
            .prepare('SELECT * FROM messages ORDER BY receive_date DESC')
            .all<StoredMessage>();
        return results;
    }

    async insertMessage(message: Message, provider: string): Promise<void> {
        const where = DEDUP_COLUMNS.map((c) => `${c} = ?`).join(' AND ');
        const sql =
            'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) ' +
            'SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (' +
            `SELECT 1 FROM messages WHERE ${where} AND receive_date >= ?)`;
        const t = dedupTuple(message, provider);
        await this.db.prepare(sql)
            .bind(message.message, message.source, message.destination, message.receive_date, provider,
                  ...DEDUP_COLUMNS.map((c) => t[c]), dedupCutoff())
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
