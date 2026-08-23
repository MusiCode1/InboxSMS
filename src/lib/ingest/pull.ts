import type { Message } from '$lib/types';
import type { IngestConfig, IngestStore, PullResult, ProviderError } from './types.ts';
import { fetchYemotMessages } from './yemot.ts';
import { fetchZadarmaNumbers } from './zadarma.ts';
import { formatPhone } from '../utils/phone.ts';
import { apiLogger } from '../server/logger.ts';

export interface ProviderSpec {
	name: string;
	fetch: (cfg: IngestConfig) => Promise<Message[]>;
}

/**
 * היום — ימות בלבד. זדרמה עובדת רק ב-push (webhook); `fetchMessages()` שלה
 * מחזירה `[]` היום (אין API לשליפה), ולכן רישום אותה כאן לא היה משנה `inserted`.
 * ראו את ההערה ב-`db/dedup.ts`.
 */
const PROVIDERS: ProviderSpec[] = [{ name: 'yemot', fetch: fetchYemotMessages }];

/**
 * מנוע-המשיכה הגנרי. מוזרק בטסטים (`pull.test.ts`) כדי לבדוק בידוד-שגיאות
 * בין ספקים בלי לגעת ברשת. `pullAll` היא רק חיווט הרשימה האמיתית מעליו.
 */
export async function pullFrom(
	providers: ProviderSpec[],
	cfg: IngestConfig,
	store: IngestStore
): Promise<PullResult> {
	const errors: ProviderError[] = [];
	let inserted = 0;
	for (const provider of providers) {
		try {
			const messages = await provider.fetch(cfg);
			if (messages.length > 0) {
				const n = await store.insertMessages(messages, provider.name);
				inserted += n;
				// 🔴 שם השדה בלוג נשאר `inserted` והערך נשאר פר-ספק — זהה להיום.
				apiLogger.debug(
					{ provider: provider.name, fetched: messages.length, inserted: n },
					'סנכרון הודעות'
				);
			}
		} catch (error) {
			const message = error instanceof Error ? error.message : 'unknown';
			apiLogger.error({ provider: provider.name, error: message }, 'שגיאה בשליפת הודעות מפרוביידר');
			errors.push({ provider: provider.name, message });
		}
	}
	return { inserted, errors };
}

/** משיכה מכל הספקים ושמירה. שגיאת ספק אינה מפילה את השאר — היא מוחזרת. */
export async function pullAll(cfg: IngestConfig, store: IngestStore): Promise<PullResult> {
	return pullFrom(PROVIDERS, cfg, store);
}

/**
 * «קרון נכשל לגמרי» — אף ספק לא הצליח להכניס ולו שורה אחת, ולפחות ספק אחד
 * זרק. הצלחה חלקית (`inserted > 0`) אינה כשל, וגם לא ריצה תקינה שפשוט לא
 * הייתה בה שורה חדשה (`errors: []`, `inserted: 0` — המצב הרגיל בין קרונים).
 * `scheduled()` ב-Worker זורק בדיוק כשזה `true` (אביגיל, diff-review, ממצא 3).
 */
export function pullFailed(result: PullResult): boolean {
	return result.errors.length > 0 && result.inserted === 0;
}

/** מספר-הבית + מספרי זדרמה, מנורמלים ב-`formatPhone`, בלי כפילויות. */
export async function listNumbers(
	cfg: IngestConfig
): Promise<{ phoneNumber?: string; numbers: string[] }> {
	const phones: string[] = [];

	const yemotPhone = cfg.yemotUsername;
	if (yemotPhone) phones.push(formatPhone(yemotPhone));

	const zadarmaNumbers = await fetchZadarmaNumbers(cfg);
	for (const num of zadarmaNumbers) {
		const formatted = formatPhone(num);
		if (!phones.includes(formatted)) phones.push(formatted);
	}

	return { phoneNumber: cfg.yemotUsername, numbers: phones };
}
