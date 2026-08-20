import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { syncNow } from '$lib/server/sync';

/**
 * משיכה מכוונת מכל הספקים אל D1. **מתעלמת מהחנק** במכוון:
 * זו קריאה מתוזמנת, לא polling מקרי (פקודת-המשימה §8א0).
 *
 * 🔴 קריאה עם כותרת `Origin` זרה תקבל **403 מ-`hooks.server.ts`** לפני שהיא מגיעה
 * לכאן (עובדה 16). `curl` ו-`fetch` של Worker אינם שולחים `Origin` ⇒ תקין.
 */
export const POST: RequestHandler = async ({ request }) => {
	assertApiKey(request);
	const { inserted, fetchedAt, errors } = await syncNow();
	return json({ inserted, fetchedAt, errors });
};
