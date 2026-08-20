import type { Message } from '$lib/types';

/**
 * חלון הדדופ. מסירה חוזרת של זדרמה מגיעה תוך שניות-דקות;
 * הודעה זהה כעבור שעה היא הודעה אמיתית, לא כפילות.
 */
export const DEDUP_WINDOW_MS = 10 * 60 * 1000;

/**
 * העמודות שמגדירות זהות של הודעה.
 * **מכאן נבנים גם ה-WHERE של D1 וגם ההשוואה של MockDB** — אין שכפול של הכלל.
 * שינוי כאן משנה את שני המימושים יחד. קבוע בזמן-קומפילציה — לא מגיע מקלט משתמש.
 */
export const DEDUP_COLUMNS = ['provider', 'source', 'destination', 'message'] as const;

export type DedupTuple = Record<(typeof DEDUP_COLUMNS)[number], string>;

export function dedupTuple(m: Message, provider: string): DedupTuple {
	return { provider, source: m.source, destination: m.destination, message: m.message };
}

/** גבול-תחתון להשוואה לקסיקוגרפית מול `receive_date` בפורמט ISO. */
export function dedupCutoff(now: Date = new Date()): string {
	return new Date(now.getTime() - DEDUP_WINDOW_MS).toISOString();
}
