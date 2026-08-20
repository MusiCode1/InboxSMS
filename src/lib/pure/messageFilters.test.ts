import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { filterMessages } from './messageFilters.ts';
import type { StoredMessage } from '../types.ts';

function msg(overrides: Partial<StoredMessage>): StoredMessage {
	return {
		id: 1,
		provider: 'yemot',
		created_at: '2026-08-16T10:00:00.000Z',
		message: 'test',
		source: '972515131038',
		destination: '972515131038',
		receive_date: '2026-08-16 13:10:02',
		...overrides
	};
}

describe('filterMessages — dest', () => {
	test('dest מקומי מוצא בינלאומי', () => {
		const rows = [msg({ id: 1, destination: '972559661922' })];
		assert.equal(filterMessages(rows, { dest: '0559661922' }).length, 1);
	});

	test('dest בינלאומי מוצא מקומי מאוחסן', () => {
		const rows = [msg({ id: 1, destination: '0559661922' })];
		assert.equal(filterMessages(rows, { dest: '972559661922' }).length, 1);
	});

	test('dest בלי ספרות (abc) → [] — נכשל סגור', () => {
		const rows = [msg({ id: 1, destination: '972559661922' })];
		assert.deepEqual(filterMessages(rows, { dest: 'abc' }), []);
	});

	test('dest שאינו תואם אינו דולף ליעד אחר', () => {
		const rows = [msg({ id: 1, destination: '972515131038' })];
		assert.equal(filterMessages(rows, { dest: '0559661922' }).length, 0);
	});
});

describe('filterMessages — sender', () => {
	test('sender מקומי מוצא בינלאומי', () => {
		const rows = [msg({ id: 1, source: '972559661922' })];
		assert.equal(filterMessages(rows, { sender: '0559661922' }).length, 1);
	});

	test('sender שאינו תואם אינו דולף לשולח אחר', () => {
		const rows = [msg({ id: 1, source: '972515131038' })];
		assert.equal(filterMessages(rows, { sender: '0559661922' }).length, 0);
	});
});

describe('filterMessages — since', () => {
	const now = Date.parse('2026-08-16T11:00:00.000Z');

	test('חלון since מכיל חותמת ערומה טרייה ו-ISO טרייה', () => {
		const rows = [
			msg({ id: 1, receive_date: '2026-08-16 13:55:00' }), // ~5min before now local→UTC
			msg({ id: 2, receive_date: '2026-08-16T10:58:00.000Z' })
		];
		const out = filterMessages(rows, { sinceSeconds: 600, now });
		assert.equal(out.length, 2);
	});

	test('חלון since מוציא חותמת ישנה', () => {
		const rows = [msg({ id: 1, receive_date: '2020-01-01T00:00:00.000Z' })];
		assert.equal(filterMessages(rows, { sinceSeconds: 600, now }).length, 0);
	});

	test('שורה עם receive_date פגום אינה מפילה', () => {
		const rows = [msg({ id: 1, receive_date: 'not-a-date' })];
		assert.doesNotThrow(() => filterMessages(rows, { sinceSeconds: 600, now }));
		assert.equal(filterMessages(rows, { sinceSeconds: 600, now }).length, 0);
	});
});

describe('filterMessages — limit', () => {
	test('limit=0 → []', () => {
		const rows = [msg({ id: 1 })];
		assert.deepEqual(filterMessages(rows, { limit: 0 }), []);
	});

	test('limit חותך אחרי המיון — מחזיר את החדשות', () => {
		const rows = [
			msg({ id: 1, receive_date: '2026-08-16T09:00:00.000Z' }),
			msg({ id: 2, receive_date: '2026-08-16T11:00:00.000Z' }),
			msg({ id: 3, receive_date: '2026-08-16T10:00:00.000Z' })
		];
		const out = filterMessages(rows, { limit: 2 });
		assert.deepEqual(
			out.map((m) => m.id),
			[2, 3]
		);
	});
});
