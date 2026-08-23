import type { Message } from '$lib/types';
import type { WebhookProvider } from './types';
import { env } from '$env/dynamic/private';
import { isDebugOn } from '$lib/pure/debugFlags';
import {
	zadarmaEcho,
	verifyZadarma,
	parseZadarma,
	fetchZadarmaNumbers
} from '$lib/ingest/zadarma.ts';
import type { IngestConfig } from '$lib/ingest/types.ts';

/**
 * מתאם דק ל-`$lib/ingest/zadarma.ts` — קומיט 1 של ingest-worker. הלוגיקה
 * עצמה חולצה למודול חסר-`$env` כדי שגם ה-Worker וגם Pages יריצו אותו קוד.
 */
function config(): IngestConfig {
	return {
		zadarmaKey: env.ZADARMA_KEY,
		zadarmaSecret: env.ZADARMA_SECRET,
		zadarmaAllowedIps: env.ZADARMA_ALLOWED_IPS
	};
}

export async function fetchDirectNumbers(): Promise<string[]> {
	return fetchZadarmaNumbers(config());
}

export class ZadarmaProvider implements WebhookProvider {
	readonly name = 'zadarma';

	async fetchMessages(): Promise<Message[]> {
		// זדרמה עובד רק ב-push (webhook), אין API לשליפת הודעות
		return [];
	}

	async handleEcho(form: FormData): Promise<Response | null> {
		return zadarmaEcho(form);
	}

	async verifyWebhook(request: Request, clientIP: string, form: FormData): Promise<boolean> {
		return verifyZadarma(
			config(),
			{
				signature: request.headers.get('Signature'),
				result: form.get('result')?.toString() ?? null,
				clientIp: clientIP,
				forwardedFor: request.headers.get('X-Forwarded-For')
			},
			isDebugOn(env.DEBUG_WEBHOOK_RAW)
		);
	}

	async parseWebhook(form: FormData): Promise<Message | null> {
		return parseZadarma(form, isDebugOn(env.DEBUG_WEBHOOK_RAW));
	}
}
