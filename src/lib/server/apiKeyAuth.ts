import { env } from '$env/dynamic/private';
import { error } from '@sveltejs/kit';
import { checkApiKey } from '$lib/pure/apiKey';

/** אימות מכונה-מול-מכונה ל-`/api/*` (Bearer או `X-API-Key`). */
export function assertApiKey(request: Request): void {
	const verdict = checkApiKey(
		env.API_KEY,
		request.headers.get('authorization'),
		request.headers.get('x-api-key')
	);
	if (verdict === 'unconfigured') error(503, 'API_KEY is not configured on the server');
	if (verdict === 'unauthorized') error(401, 'Unauthorized');
}
