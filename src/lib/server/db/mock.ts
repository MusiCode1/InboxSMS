import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';
import { UNIQUE_COLUMNS, uniqueTuple, insertWithBump } from './dedup.ts';   // ← סיומת חובה

export class MockDB implements MessageStore {
    private messages: StoredMessage[] = [];
    private nextId = 1;

    async getAllMessages(): Promise<StoredMessage[]> {
        // מאז utc-timestamps כל receive_date הוא ISO-8601 UTC אחיד, ולכן
        // localeCompare הלקסיקוגרפי כאן הוא מיון נכון — לא מקרי כמו שהיה
        // כשהיו שני פורמטים מעורבים (ערום מימות מול ISO מזדרמה).
        return [...this.messages].sort((a, b) => b.receive_date.localeCompare(a.receive_date));
    }

    /** מקבילה ל-`UNIQUE(source, receive_date, provider)` שב-D1. חל על שני המסלולים. */
    private violatesUnique(m: Message, provider: string): boolean {
        const t = uniqueTuple(m, provider);
        return this.messages.some((x) =>
            UNIQUE_COLUMNS.every((c) => uniqueTuple(x, x.provider)[c] === t[c]));
    }

    private push(m: Message, provider: string): void {
        this.messages.push({ ...m, id: this.nextId++, provider, created_at: new Date().toISOString() });
    }

    /** מסירה בודדת (webhook) — **אין דדופ**. רק האילוץ, ואיתו קידום-חותמת. */
    async insertMessage(message: Message, provider: string): Promise<void> {
        await insertWithBump(message.receive_date, async (rd) => {
            const candidate = { ...message, receive_date: rd };
            if (this.violatesUnique(candidate, provider)) return false;
            this.push(candidate, provider);
            return true;
        });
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
