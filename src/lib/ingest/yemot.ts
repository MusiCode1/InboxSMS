import type { Message } from '$lib/types';
import type { IngestConfig } from './types.ts';
import { toUtcIso } from '../pure/datetime.ts';
import { apiLogger } from '../server/logger.ts';

/**
 * חולץ מהמימוש הישן ב-`providers/` (השכבה שנמחקת בקומיט 4) בלי שינוי
 * התנהגות (קומיט 1 של ingest-worker). בלי `$env`/`$app` — נבנה גם ע"י
 * wrangler וגם ע"י vite.
 */

const ISO_Z_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * הועלה מ-100 ל-500 בקומיט 5. מה שנמדד (עובדה 15ב): `limit=500` מתקבל
 * ואינו נדחה ואינו מקצץ. מה שלא נמדד: התנהגות מעל 100 שורות — המאגר
 * המקומי קטן מזה (54 היום). `limit` אינו תקרת-ספק, ו-`offset`/`page`/`from`
 * אינם נתמכים ב-API של ימות — הם נזנחים.
 */
export const YEMOT_DEFAULT_LIMIT = 500;

interface ApiResponse {
	responseStatus: string;
	message?: string;
}

interface LoginResponse extends ApiResponse {
	token?: string;
}

interface MessagesResponse extends ApiResponse {
	rows?: Message[];
}

function apiUrl(cfg: IngestConfig): string {
	return cfg.yemotApiUrl || 'https://www.call2all.co.il/ym/api/';
}

async function callApi<T extends ApiResponse, R>(
	cfg: IngestConfig,
	endpoint: string,
	body: Record<string, unknown>,
	logPrefix: string,
	extractResult: (data: T) => R | undefined
): Promise<R> {
	apiLogger.debug(`שליחת בקשת ${logPrefix}`);
	const response = await fetch(`${apiUrl(cfg)}${endpoint}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(body)
	});

	try {
		const data: T = await response.json();
		apiLogger.debug({ status: data.responseStatus }, `תשובת שרת ל${logPrefix}`);

		if (!data || typeof data !== 'object') {
			throw new Error('תשובה לא תקינה מהשרת');
		}

		const result = extractResult(data);
		if (data.responseStatus === 'OK' && result !== undefined) {
			return result;
		}

		apiLogger.error({ error: data.message }, `שגיאה ב${logPrefix}`);
		throw new Error(data.message || `שגיאה ב${logPrefix}`);
	} catch (error) {
		apiLogger.error(
			{ error: error instanceof Error ? error.message : 'unknown error' },
			`שגיאה בעיבוד תשובת ${logPrefix}`
		);
		throw new Error(`שגיאה בעיבוד תשובת ${logPrefix}`);
	}
}

async function login(cfg: IngestConfig): Promise<string> {
	apiLogger.warn('ניסיון התחברות עם שם משתמש וסיסמה (גיבוי)', { username: cfg.yemotUsername });
	return callApi<LoginResponse, string>(
		cfg,
		'Login',
		{ username: cfg.yemotUsername, password: cfg.yemotPassword },
		'התחברות',
		(data) => {
			if (data.token) {
				apiLogger.debug('התקבל טוקן חדש');
				return data.token;
			}
			apiLogger.error('לא התקבל טוקן בתשובת השרת');
			throw new Error('לא התקבל טוקן בתשובת השרת');
		}
	);
}

async function getMessages(cfg: IngestConfig, token: string): Promise<Message[]> {
	return callApi<MessagesResponse, Message[]>(
		cfg,
		'GetIncomingSms',
		{ token, limit: cfg.yemotLimit ?? YEMOT_DEFAULT_LIMIT },
		'קבלת הודעות',
		(data) => {
			if (Array.isArray(data.rows)) {
				return data.rows;
			}
			apiLogger.debug('לא התקבלו הודעות מהשרת');
			return [];
		}
	);
}

async function getApiToken(cfg: IngestConfig): Promise<string> {
	if (cfg.yemotApiKey) {
		apiLogger.debug('שימוש ב-API key קבוע');
		return cfg.yemotApiKey;
	}

	apiLogger.warn('YEMOT_API_KEY לא מוגדר, נופל לחיבור עם שם משתמש וסיסמה');
	return login(cfg);
}

/** משיכה + המרת `receive_date` ל-UTC (`toUtcIso`) + אזהרת `YEMOT_DATE_UNPARSED`. */
export async function fetchYemotMessages(cfg: IngestConfig): Promise<Message[]> {
	apiLogger.debug('Yemot: שליפת הודעות');
	const token = await getApiToken(cfg);
	const rows = await getMessages(cfg, token);
	// ימות מחזירה `receive_date` ערום בשעון ישראל. האחסון אחיד ב-UTC, ולכן
	// ההמרה כאן — בגבול שבו הפורמט הזר נכנס.
	const messages = rows.map((m) => {
		const receive_date = toUtcIso(m.receive_date);
		if (!ISO_Z_RE.test(receive_date)) {
			// לא מפילים את המשיכה בגלל שורה אחת — אבל משאירים ראיה.
			apiLogger.warn({ receive_date: m.receive_date }, 'YEMOT_DATE_UNPARSED');
		}
		return { ...m, receive_date };
	});
	apiLogger.debug({ count: messages.length }, 'Yemot: התקבלו הודעות');
	return messages;
}
