import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseServerDate, formatServerDate, toUtcIso, DEFAULT_TIMEZONE } from './datetime.ts';

describe('parseServerDate', () => {
	test('לא תלוי ב-TZ של המכונה — שעון קיץ', () => {
		assert.equal(parseServerDate('2024-07-30 22:40:54'), Date.UTC(2024, 6, 30, 19, 40, 54));
	});

	test('שעון חורף (IST, +02:00)', () => {
		assert.equal(parseServerDate('2024-01-15 10:30:00'), Date.UTC(2024, 0, 15, 8, 30, 0));
	});

	test('מכבד אזור זמן שכבר קיים במחרוזת', () => {
		assert.equal(parseServerDate('2024-07-30T19:40:54Z'), Date.UTC(2024, 6, 30, 19, 40, 54));
	});

	test('אזור זמן חלופי', () => {
		assert.equal(parseServerDate('2024-07-30 22:40:54', 'UTC'), Date.UTC(2024, 6, 30, 22, 40, 54));
	});

	test('ערך ריק מחזיר NaN', () => {
		assert.ok(Number.isNaN(parseServerDate('')));
		assert.ok(Number.isNaN(parseServerDate(null)));
	});

	test('ברירת המחדל היא שעון ישראל', () => {
		assert.equal(DEFAULT_TIMEZONE, 'Asia/Jerusalem');
	});
});

describe('formatServerDate', () => {
	test('מציג את שעון הקיר המקורי בכל TZ של הצופה', () => {
		assert.match(formatServerDate('2024-07-30 22:40:54'), /22:40:54/);
	});

	test('קלט לא תקין מוחזר כמו שהוא ולא כ-Invalid Date', () => {
		assert.equal(formatServerDate('לא תאריך'), 'לא תאריך');
	});
});

describe('toUtcIso', () => {
	test('שעון קיץ (IDT, +3)', () => {
		assert.equal(toUtcIso('2026-08-16 13:10:02'), '2026-08-16T10:10:02.000Z');
	});

	test('שעון חורף (IST, +2)', () => {
		assert.equal(toUtcIso('2026-01-15 12:00:00'), '2026-01-15T10:00:00.000Z');
	});

	test('שעון חורף נוסף', () => {
		assert.equal(toUtcIso('2025-07-15 12:00:00'), '2025-07-15T09:00:00.000Z');
	});

	test('אידמפוטנטי — קלט שכבר Z חוזר זהה', () => {
		assert.equal(toUtcIso('2026-08-16T10:10:02.000Z'), '2026-08-16T10:10:02.000Z');
	});

	test('מפריד T בלי אזור-זמן — עדיין נחשב ערום', () => {
		assert.equal(toUtcIso('2026-08-16T13:10:02'), '2026-08-16T10:10:02.000Z');
	});

	test('שניות חסרות', () => {
		assert.equal(toUtcIso('2026-08-16 13:10'), '2026-08-16T10:10:00.000Z');
	});

	test('קלט לא תקין מוחזר כמו שהוא', () => {
		assert.equal(toUtcIso('לא תאריך'), 'לא תאריך');
	});

	test('ריק/null/undefined מחזירים מחרוזת ריקה', () => {
		assert.equal(toUtcIso(''), '');
		assert.equal(toUtcIso(null), '');
		assert.equal(toUtcIso(undefined), '');
	});

	test('אי-תלות ב-TZ של המכונה — פרמטר timeZone מפורש', () => {
		assert.equal(toUtcIso('2026-08-16 13:10:02', 'UTC'), '2026-08-16T13:10:02.000Z');
	});
});
