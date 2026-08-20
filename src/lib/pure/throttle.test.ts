import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	isThrottled,
	keyTtlSec,
	parseThrottleSec,
	KV_MIN_TTL_SEC,
	DEFAULT_THROTTLE_SEC
} from './throttle.ts';

const t = Date.parse('2026-08-20T12:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

describe('isThrottled', () => {
	test('1: אין חותמת ⇒ מושכים', () => {
		assert.equal(isThrottled(null, t, 5), false);
	});

	test('2: חותמת שנייה אחת אחורה, חנק 5 ⇒ חסום', () => {
		assert.equal(isThrottled(iso(t - 1000), t, 5), true);
	});

	test('3: הגבול בדיוק פתוח — 5000ms אחורה עם חנק 5', () => {
		assert.equal(isThrottled(iso(t - 5000), t, 5), false);
	});

	test('4: רגע לפני הגבול — 4999ms אחורה עם חנק 5', () => {
		assert.equal(isThrottled(iso(t - 4999), t, 5), true);
	});

	test('5: throttleSec=0 מכבה את החנק', () => {
		assert.equal(isThrottled(iso(t - 1000), t, 0), false);
	});

	test('6: חותמת פגומה ⇒ מושכים', () => {
		assert.equal(isThrottled('not-a-date', t, 5), false);
	});

	test('7: חותמת עתידית ⇒ לא חונקים לנצח', () => {
		assert.equal(isThrottled(iso(t + 60000), t, 5), false);
	});
});

describe('parseThrottleSec', () => {
	test('8: קלט לא תקין נופל לברירת המחדל', () => {
		for (const raw of [undefined, '', 'abc', '-1', '2.5']) {
			assert.equal(parseThrottleSec(raw), DEFAULT_THROTTLE_SEC, `נכשל על ${raw}`);
		}
	});

	test('9: ערכים תקינים נשמרים', () => {
		assert.equal(parseThrottleSec('0'), 0);
		assert.equal(parseThrottleSec('30'), 30);
	});
});

describe('keyTtlSec', () => {
	test('10: רצפת ה-60 (KV_MIN_TTL_SEC)', () => {
		assert.equal(keyTtlSec(5), 60);
		assert.equal(keyTtlSec(90), 90);
		assert.equal(KV_MIN_TTL_SEC, 60);
	});
});
