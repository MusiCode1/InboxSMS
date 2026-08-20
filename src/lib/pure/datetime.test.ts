import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { parseServerDate, formatServerDate, DEFAULT_TIMEZONE } from './datetime.ts';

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
