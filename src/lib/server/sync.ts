import { env } from '$env/dynamic/private';
import { getKV } from './kv';
import { pullProviders, type ProviderError } from './sms-service';
import { apiLogger } from './logger';
import { isThrottled, keyTtlSec, parseThrottleSec } from '$lib/pure/throttle';

/** מפתח יחיד לכל התהליך. אין מפתח-לכל-ספק — החנק הוא על ה*סבב*, לא על הספק. */
export const SYNC_KEY = 'sync:last';

export interface SyncResult {
	/** האם הקריאה הזאת באמת משכה מהספקים. */
	synced: boolean;
	/** ISO של המשיכה האחרונה — הנוכחית אם `synced`, אחרת הקודמת. */
	fetchedAt: string;
	/** כמה שורות חדשות נכנסו ל-D1 בקריאה **הזאת**. נחנק ⇒ `0`. */
	inserted: number;
	errors: ProviderError[];
}

/** משיכה + חותמת. משותף ל-`syncThrottled` ול-`syncNow` כדי שלא יתפצלו. */
async function pullAndStamp(now: number, throttleSec: number): Promise<SyncResult> {
	const { inserted, errors } = await pullProviders();
	const iso = new Date(now).toISOString();
	try {
		await getKV().set(SYNC_KEY, iso, keyTtlSec(throttleSec));
	} catch (error) {
		apiLogger.error(
			{ error: error instanceof Error ? error.message : 'unknown' },
			'חנק: כתיבת חותמת נכשלה'
		);
	}
	return { synced: true, fetchedAt: iso, inserted, errors };
}

export async function syncThrottled(now: number = Date.now()): Promise<SyncResult> {
	const throttleSec = parseThrottleSec(env.REFRESH_THROTTLE_SEC);

	let last: string | null = null;
	try {
		last = await getKV().get(SYNC_KEY);
	} catch (error) {
		// קריאת KV שנכשלה אינה מצדיקה 500 לסוכן — היא רק מבטלת את החנק לסבב הזה.
		apiLogger.warn(
			{ error: error instanceof Error ? error.message : 'unknown' },
			'חנק: קריאת KV נכשלה'
		);
	}

	if (isThrottled(last, now, throttleSec)) {
		return { synced: false, fetchedAt: last as string, inserted: 0, errors: [] };
	}

	return pullAndStamp(now, throttleSec);
}

/**
 * משיכה **מכוונת** — מה שה-Worker המתוזמן של סלייס B יקרא אליו.
 *
 * 🔴 **אינו קורא את החנק בכלל** (פקודת-המשימה §8א0: «קריאה מכוונת, לא polling מקרי»).
 * אבל הוא **כן מחדש את החותמת**, כי הוא באמת משך — ראה §9 ש"פ 9.
 */
export async function syncNow(now: number = Date.now()): Promise<SyncResult> {
	return pullAndStamp(now, parseThrottleSec(env.REFRESH_THROTTLE_SEC));
}
