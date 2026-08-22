import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';
import { insertWithBump } from './dedup.ts';
import { dbLogger } from '../logger.ts';

export class D1MessageStore implements MessageStore {
    private db: D1Database;
    constructor(db: D1Database) { this.db = db; }

    async getAllMessages(): Promise<StoredMessage[]> {
        const { results } = await this.db
            .prepare('SELECT * FROM messages ORDER BY receive_date DESC')
            .all<StoredMessage>();
        return results;
    }

    // ⛔ אין דדופ במסלול ה-webhook. ראו את הערת-הפתיחה ב-dedup.ts.
    async insertMessage(message: Message, provider: string): Promise<void> {
        const sql =
            'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) ' +
            'VALUES (?, ?, ?, ?, ?)';
        const stored = await insertWithBump(message.receive_date, async (rd) => {
            const res = await this.db.prepare(sql)
                .bind(message.message, message.source, message.destination, rd, provider).run();
            return res.meta.changes > 0;
        });
        if (stored === null) {
            dbLogger.error({ provider, source: message.source, receive_date: message.receive_date },
                'WEBHOOK_INSERT_DROPPED');
            return;
        }
        if (stored !== message.receive_date) {
            dbLogger.warn({ provider, from: message.receive_date, to: stored },
                'התנגשות UNIQUE — החותמת קודמה');
        }
    }

    /**
     * מפתח-הדדופ הוא האילוץ `UNIQUE(source, receive_date, provider)`. **לא** מקדמים
     * כאן חותמת — קידום היה הופך כל משיכה חוזרת ל-53 שורות חדשות.
     */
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
