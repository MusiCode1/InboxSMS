import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { nonNegativeIntParam } from '$lib/server/queryParams';
import { syncThrottled } from '$lib/server/sync';
import { getDB } from '$lib/server/db';
import { filterMessages } from '$lib/pure/messageFilters';

const DEFAULT_LIMIT = 100;

export const GET: RequestHandler = async ({ request, url }) => {
	assertApiKey(request);

	// אימות פרמטרים **לפני** המשיכה: בקשה שגויה לא תשלם בקריאה לספק.
	const sinceSeconds = nonNegativeIntParam(url.searchParams.get('since'), 'since', undefined);
	const limit = nonNegativeIntParam(url.searchParams.get('limit'), 'limit', DEFAULT_LIMIT);

	const { synced, fetchedAt, errors } = await syncThrottled();

	// D1 הוא מקור האמת — הודעות זדרמה קיימות רק כאן (פקודת-המשימה §3.3).
	const rows = await getDB().getAllMessages();
	const messages = filterMessages(rows, {
		dest: url.searchParams.get('dest'),
		sender: url.searchParams.get('sender'),
		sinceSeconds,
		limit
	});

	return json({ messages, count: messages.length, total: rows.length, synced, fetchedAt, errors });
};
