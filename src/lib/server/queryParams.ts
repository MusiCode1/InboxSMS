import { error } from '@sveltejs/kit';

/**
 * קורא פרמטר מספרי לא-שלילי מה-query.
 *
 * `Number(...)` לבדו מקבל `"0"` ואז בדיקות `> 0` במורד הזרם הופכות אותו
 * ל"בלי הגבלה" — ההפך מהכוונה. כאן `0` הוא אפס, וקלט לא תקין הוא 400.
 */
export function nonNegativeIntParam(
	value: string | null,
	name: string,
	fallback: number | undefined
): number | undefined {
	if (value === null || value.trim() === '') return fallback;

	const parsed = Number(value);
	if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
		error(400, `Query parameter "${name}" must be a non-negative integer`);
	}
	return parsed;
}
