import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';
import { DEDUP_COLUMNS, dedupCutoff, dedupTuple } from './dedup.ts';   // ← סיומת חובה

export class MockDB implements MessageStore {
    private messages: StoredMessage[] = [];
    private nextId = 1;

    async getAllMessages(): Promise<StoredMessage[]> {
        return [...this.messages].sort((a, b) => b.receive_date.localeCompare(a.receive_date));
    }

    /** מקבילה ל-`UNIQUE(source, receive_date, provider)` שב-D1. חל על שני המסלולים. */
    private violatesUnique(m: Message, provider: string): boolean {
        return this.messages.some(
            (x) => x.source === m.source && x.receive_date === m.receive_date && x.provider === provider
        );
    }

    private push(m: Message, provider: string): void {
        this.messages.push({ ...m, id: this.nextId++, provider, created_at: new Date().toISOString() });
    }

    /** מסירה בודדת (webhook) — דדופ מבוסס-תוכן בתוך חלון, **בנוסף** ל-UNIQUE. */
    async insertMessage(message: Message, provider: string): Promise<void> {
        if (this.violatesUnique(message, provider)) return;
        const t = dedupTuple(message, provider);
        const cutoff = dedupCutoff();
        const dup = this.messages.some(
            (m) =>
                DEDUP_COLUMNS.every((c) => dedupTuple(m, m.provider)[c] === t[c]) &&
                m.receive_date >= cutoff
        );
        if (dup) return;
        this.push(message, provider);
    }

    /** ייבוא-אצווה (ימות) — **רק** סמנטיקת UNIQUE. אין דדופ-תוכן. זו הדרישה. */
    async insertMessages(messages: Message[], provider: string): Promise<number> {
        let inserted = 0;
        for (const msg of messages) {
            if (this.violatesUnique(msg, provider)) continue;
            this.push(msg, provider);
            inserted++;
        }
        return inserted;
    }
}
