import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { matchWebhookProvider } from './types.ts';

describe('matchWebhookProvider', () => {
	// אביגיל, ingest-worker diff-review, ממצא 7 🟢: הכתובת המדובקת בפאנל של
	// זדרמה עלולה לכלול סלאש-סופי; Pages היה סובל אותו (308), ה-Worker לא (404).
	test('נתיב רגיל — מחזיר את שם הספק', () => {
		assert.equal(matchWebhookProvider('/api/webhook/zadarma'), 'zadarma');
	});

	test('סלאש-סופי — נסבל, אותו שם ספק', () => {
		assert.equal(matchWebhookProvider('/api/webhook/zadarma/'), 'zadarma');
	});

	test('סגמנט-ספק נוסף (כמו path-traversal) — לא תואם', () => {
		assert.equal(matchWebhookProvider('/api/webhook/zadarma/extra'), null);
	});

	test('בלי סגמנט ספק בכלל — לא תואם', () => {
		assert.equal(matchWebhookProvider('/api/webhook/'), null);
		assert.equal(matchWebhookProvider('/api/webhook'), null);
	});

	test('נתיב לא קשור — לא תואם', () => {
		assert.equal(matchWebhookProvider('/api/messages'), null);
	});
});
