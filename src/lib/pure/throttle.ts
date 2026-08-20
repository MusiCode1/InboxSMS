/**
 * החלטת החנק. מודול טהור — בלי KV, בלי `$env`, בלי SvelteKit.
 *
 * 🔴 למה השוואת-חותמות ולא TTL כמנגנון:
 * Cloudflare KV **דוחה `expirationTtl < 60`** (נמדד — §0.5 עובדה 2, גם מקומית
 * מול miniflare). חנק של 5 שניות דרך TTL פשוט אינו קיים. ה-TTL כאן משמש רק
 * לניקוי המפתח, וההחלטה עצמה היא השוואה בין החותמת השמורה לבין עכשיו.
 */
export const KV_MIN_TTL_SEC = 60;
export const DEFAULT_THROTTLE_SEC = 5;

/** קלט לא-תקין נופל לברירת המחדל ולא מבטל את החנק בשקט. */
export function parseThrottleSec(raw: string | undefined): number {
	if (raw === undefined || raw.trim() === '') return DEFAULT_THROTTLE_SEC;
	const n = Number(raw);
	if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) return DEFAULT_THROTTLE_SEC;
	return n;
}

export function keyTtlSec(throttleSec: number): number {
	return Math.max(throttleSec, KV_MIN_TTL_SEC);
}

/** `lastIso` — הערך ששמור ב-KV, או `null`. ספק: אל תחנוק. */
export function isThrottled(lastIso: string | null, nowMs: number, throttleSec: number): boolean {
	if (throttleSec <= 0 || !lastIso) return false;
	const last = Date.parse(lastIso);
	if (!Number.isFinite(last)) return false; // ערך פגום ⇒ מושכים
	if (last > nowMs) return false; // חותמת עתידית ⇒ לא חונקים לנצח
	return nowMs - last < throttleSec * 1000;
}
