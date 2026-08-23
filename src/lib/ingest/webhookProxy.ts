import { apiLogger } from '../server/logger.ts';

/**
 * חולץ מ-`src/lib/server/ingest/index.ts` (קומיט 4, ingest-worker) כדי שיהיה
 * ניתן לבדוק אותו ביוניט־טסט: הקובץ המקורי מייבא `$env/dynamic/private`
 * ברמת המודול, ו-`node --test` לא מסוגל לפתור virtual module של SvelteKit —
 * כלומר לא ניתן לייבא אותו כלל מחוץ ל-vite/wrangler (אביגיל, diff-review,
 * ממצא 4 🟡). הלוגיקה הטהורה (בלי `$env`) עברה לכאן; `ingest/index.ts` הפך
 * לעטיפה דקה שקוראת ל-`getIngest()` ואז מאצילה הנה. השומר על `$lib/server`
 * (הערה ג2 בדוח) לא נפגע — `ingest/index.ts` עדיין מייבא `$env` ברמת המודול.
 */

export interface ProxyFetcher {
	fetch(input: string, init?: RequestInit): Promise<Response>;
}

/** Host פנימי בלבד — לעולם לא יוצא מה-binding. דרוש כי `fetch` מצפה ל-URL מלא. */
export const INTERNAL_BASE = 'http://ingest.internal';

/**
 * הספקים (זדרמה/ימות) לא שולחים cookie/authorization — אלה שייכים לסשן
 * הדפדפן של המשתמשת, ואין ל-Worker בהן צורך (כלב, בדיקת-שלב, ממצא 8).
 * content-length/transfer-encoding מתארות את הגוף שהמקור שלח, לא את הגוף
 * שהגוף-שהועבר מכיל בפועל — כשהשניים אינם תואמים undici זורק ("Request body
 * length does not match content-length header"), ה-Worker לא רואה כלום,
 * וההודעה נבלעת עם 200 (כלב, אימות-סוף-סלייס, ממצא 1). אלה כותרות של שכבת-
 * ההעברה; fetch יקבע אותן מחדש נכון לפי הגוף שנשלח בפועל.
 */
export function buildProxyHeaders(source: Headers, clientIp: string): Headers {
	const headers = new Headers(source);
	headers.delete('cookie');
	headers.delete('authorization');
	headers.delete('content-length');
	headers.delete('transfer-encoding');
	headers.set('CF-Connecting-IP', clientIp);
	return headers;
}

/** מקודד את שם הספק — סגמנט-נתיב, לא ערך חופשי. שומר על ה-query כמות שהיא. */
export function buildProxyPath(provider: string, search: string): string {
	return `${INTERNAL_BASE}/api/webhook/${encodeURIComponent(provider)}${search}`;
}

/**
 * אינה זורקת. `null` = הבינדינג נכשל (רשת/timeout/וכו') — הקורא (route)
 * מחליט מה לעשות (לעולם לא 500, ראו `+server.ts`).
 */
export async function proxyWebhook(
	ingest: ProxyFetcher,
	args: {
		provider: string;
		method: string;
		search: string;
		headers: Headers;
		clientIp: string;
		body: ArrayBuffer | null;
	}
): Promise<Response | null> {
	const headers = buildProxyHeaders(args.headers, args.clientIp);
	try {
		const raw = await ingest.fetch(buildProxyPath(args.provider, args.search), {
			method: args.method,
			headers,
			body: args.body ?? undefined
		});
		// 🔴 ה-Response שחוזר מה-binding אינו מזוהה ע"י `instanceof Response` של
		// SvelteKit ("handler should return a Response object") — realm אחר
		// (workerd, לא Node). בונים מופע-Response מקומי מהתוכן והסטטוס.
		const bodyBuffer = await raw.arrayBuffer();
		return new Response(bodyBuffer, {
			status: raw.status,
			statusText: raw.statusText,
			headers: raw.headers
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'unknown';
		apiLogger.error({ error: message, provider: args.provider }, 'Ingest: פרוקסי webhook נכשל');
		return null;
	}
}
