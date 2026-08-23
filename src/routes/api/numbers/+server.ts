import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { getAvailablePhoneNumbersResult } from '$lib/server/sms-service';

/**
 * חוזה קפוא (פקודת-המשימה §2): רשימת-מספרים ריקה חייבת להיות מובחנת מ«הקליטה
 * מתה». אם ה-binding לא ענה — 503, לא 200 עם `numbers: []` (כלב, בדיקת-שלב
 * אחרי קומיט 4, ממצא 2 — לפני קומיט 4 המספר הגיע מ-env ולכן היה תמיד לפחות אחד).
 */
export const GET: RequestHandler = async ({ request }) => {
	assertApiKey(request);
	const { ok, numbers } = await getAvailablePhoneNumbersResult();
	if (!ok) error(503, 'Ingest worker is unavailable');
	return json({ numbers });
};
