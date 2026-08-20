/** החלטת האימות למכונה-מול-מכונה. מודול טהור — אין `$env` ואין `@sveltejs/kit`. */
export type ApiKeyVerdict = 'ok' | 'unconfigured' | 'unauthorized';

/**
 * `configured` — הערך מהשרת (`API_KEY`). ריק/חסר ⇒ `unconfigured` ⇒ **503**,
 * ולא מעבר שקט: שרת בלי מפתח אינו שרת פתוח (פקודת-המשימה §3.2).
 */
export function checkApiKey(
	configured: string | undefined,
	authorizationHeader: string | null,
	apiKeyHeader: string | null
): ApiKeyVerdict {
	const expected = configured?.trim();
	if (!expected) return 'unconfigured';

	const bearer = authorizationHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
	const provided = bearer || apiKeyHeader?.trim();
	return provided && provided === expected ? 'ok' : 'unauthorized';
}
