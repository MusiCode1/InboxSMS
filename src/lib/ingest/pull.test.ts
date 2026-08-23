import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { pullFrom, listNumbers } from './pull.ts';
import type { IngestConfig, IngestStore } from './types.ts';
import type { Message } from '$lib/types';

function fakeStore(): IngestStore & { calls: { messages: Message[]; provider: string }[] } {
	const calls: { messages: Message[]; provider: string }[] = [];
	return {
		calls,
		async insertMessage(message, provider) {
			calls.push({ messages: [message], provider });
		},
		async insertMessages(messages, provider) {
			calls.push({ messages, provider });
			return messages.length;
		}
	};
}

const cfg: IngestConfig = {};

describe('pullFrom', () => {
	test('ספק שזורק ⇒ errors באורך 1, ולא מונע inserted מהאחרים', async () => {
		const good: Message = {
			message: 'm',
			source: 's',
			destination: 'd',
			receive_date: '2026-01-01T00:00:00.000Z'
		};
		const store = fakeStore();
		const result = await pullFrom(
			[
				{
					name: 'broken',
					fetch: async () => {
						throw new Error('boom');
					}
				},
				{ name: 'ok', fetch: async () => [good] }
			],
			cfg,
			store
		);
		assert.equal(result.errors.length, 1);
		assert.equal(result.errors[0].provider, 'broken');
		assert.equal(result.errors[0].message, 'boom');
		assert.equal(result.inserted, 1);
		assert.equal(store.calls.length, 1);
		assert.equal(store.calls[0].provider, 'ok');
	});

	test('כל הספקים תקינים ומריקים ⇒ אין שגיאות, אין קריאת store', async () => {
		const store = fakeStore();
		const result = await pullFrom([{ name: 'ok', fetch: async () => [] }], cfg, store);
		assert.deepEqual(result, { inserted: 0, errors: [] });
		assert.equal(store.calls.length, 0);
	});
});

describe('listNumbers', () => {
	test('בלי כפילויות — מספר ימות מנורמל, זדרמה בולעת שגיאה ⇒ []', async () => {
		// לא מגדירים zadarmaKey/zadarmaSecret ⇒ fetchZadarmaNumbers זורקת פנימית
		// ובולעת את השגיאה (כמו היום) בלי לגעת ברשת.
		const result = await listNumbers({ yemotUsername: '972501111111' });
		assert.deepEqual(result.numbers, ['0501111111']);
		assert.equal(result.phoneNumber, '972501111111');
	});

	test('בלי yemotUsername — phoneNumber undefined, numbers ריק', async () => {
		const result = await listNumbers({});
		assert.equal(result.phoneNumber, undefined);
		assert.deepEqual(result.numbers, []);
	});
});
