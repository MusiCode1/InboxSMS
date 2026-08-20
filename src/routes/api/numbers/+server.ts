import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { getAvailablePhoneNumbers } from '$lib/server/sms-service';

export const GET: RequestHandler = async ({ request }) => {
	assertApiKey(request);
	return json({ numbers: await getAvailablePhoneNumbers() });
};
