import type { Message } from '$lib/types';

/** כל מה שהקליטה צריכה מהסביבה. מועבר כפרמטר — המודולים כאן לא קוראים env בעצמם. */
export interface IngestConfig {
	zadarmaKey?: string;
	zadarmaSecret?: string;
	zadarmaAllowedIps?: string;
	yemotApiUrl?: string;
	yemotApiKey?: string;
	yemotUsername?: string;
	yemotPassword?: string;
	yemotLimit?: number;
}

/** מה שמסלול-הכתיבה צריך. D1MessageStore מקיים אותו כמות שהוא. */
export interface IngestStore {
	insertMessage(message: Message, provider: string): Promise<void>;
	insertMessages(messages: Message[], provider: string): Promise<number>;
}

export interface ProviderError {
	provider: string;
	message: string;
}

export interface PullResult {
	inserted: number;
	errors: ProviderError[];
}

/** ספקי-webhook מוכרים — ה-Worker מחזיר 404 לכל השאר (קומיט 3). */
export const KNOWN_WEBHOOK_PROVIDERS = ['zadarma'] as const;
