import { env } from '$env/dynamic/private';
import type { Message } from '$lib/types';
import type { SmsProvider } from './types';
import { fetchYemotMessages } from '$lib/ingest/yemot.ts';
import type { IngestConfig } from '$lib/ingest/types.ts';

/**
 * מתאם דק ל-`$lib/ingest/yemot.ts` — קומיט 1 של ingest-worker. הלוגיקה עצמה
 * חולצה למודול חסר-`$env` כדי שגם ה-Worker וגם Pages יריצו אותו קוד.
 */
function config(): IngestConfig {
	return {
		yemotApiUrl: env.API_URL,
		yemotApiKey: env.YEMOT_API_KEY,
		yemotUsername: env.API_USERNAME,
		yemotPassword: env.API_PASSWORD
	};
}

export class YemotProvider implements SmsProvider {
	readonly name = 'yemot';

	async fetchMessages(): Promise<Message[]> {
		return fetchYemotMessages(config());
	}
}
