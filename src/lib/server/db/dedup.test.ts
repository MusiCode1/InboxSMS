import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { bumpReceiveDate, insertWithBump, MAX_INSERT_ATTEMPTS } from './dedup.ts';

describe('bumpReceiveDate', () => {
	test('1: ISO-Z, ברירת מחדל — קידום במילישנייה אחת', () => {
		assert.equal(
			bumpReceiveDate('2026-08-22T14:34:25.666Z'),
			'2026-08-22T14:34:25.667Z'
		);
	});

	test('2: ISO-Z, קידום מפורש של 5ms', () => {
		assert.equal(
			bumpReceiveDate('2026-08-22T14:34:25.666Z', 5),
			'2026-08-22T14:34:25.671Z'
		);
	});

	test('3: פורמט ערום של ימות — מוחזר כמות שהוא', () => {
		assert.equal(bumpReceiveDate('2026-08-16 13:10:02'), '2026-08-16 13:10:02');
	});

	test('4: מחרוזת שאינה תאריך כלל — מוחזרת כמות שהיא', () => {
		assert.equal(bumpReceiveDate('שלום'), 'שלום');
	});

	test('10: נשא במילישניות — 999 מתגלגל לשנייה הבאה, לא ל-1000', () => {
		assert.equal(
			bumpReceiveDate('2026-08-22T10:00:00.999Z'),
			'2026-08-22T10:00:01.000Z'
		);
	});

	test('11: נשא דרך גבול הדקה', () => {
		assert.equal(
			bumpReceiveDate('2026-08-22T10:00:59.999Z'),
			'2026-08-22T10:01:00.000Z'
		);
	});

	test('12: שרשור שלוש קידומים דרך גבול-נשא — שלוש חותמות שונות ותקינות', () => {
		const t1 = bumpReceiveDate('2026-08-22T10:00:00.998Z');
		assert.equal(t1, '2026-08-22T10:00:00.999Z');
		const t2 = bumpReceiveDate(t1);
		assert.equal(t2, '2026-08-22T10:00:01.000Z');
		const t3 = bumpReceiveDate(t2);
		assert.equal(t3, '2026-08-22T10:00:01.001Z');
	});

	test('13: אי-רגרסיה — הפורמט הערום של ימות עדיין מוחזר כמות שהוא ליד גבול-נשא', () => {
		assert.equal(bumpReceiveDate('2026-08-16 13:10:02'), '2026-08-16 13:10:02');
	});
});

describe('insertWithBump', () => {
	test('5: הניסיון הראשון מצליח — מחזיר את החותמת המקורית, attempt נקרא פעם אחת', async () => {
		let calls = 0;
		const result = await insertWithBump('2026-08-22T14:34:25.666Z', async () => {
			calls++;
			return true;
		});
		assert.equal(result, '2026-08-22T14:34:25.666Z');
		assert.equal(calls, 1);
	});

	test('6: החותמת הראשונה תפוסה — מחזיר +1ms, שתי קריאות', async () => {
		let calls = 0;
		const result = await insertWithBump('2026-08-22T14:34:25.666Z', async () => {
			calls++;
			return calls > 1;
		});
		assert.equal(result, '2026-08-22T14:34:25.667Z');
		assert.equal(calls, 2);
	});

	test('7: שתי חותמות תפוסות — מחזיר +2ms, שלוש קריאות', async () => {
		let calls = 0;
		const result = await insertWithBump('2026-08-22T14:34:25.666Z', async () => {
			calls++;
			return calls > 2;
		});
		assert.equal(result, '2026-08-22T14:34:25.668Z');
		assert.equal(calls, 3);
	});

	test('8: הכול תפוס — null, בדיוק MAX_INSERT_ATTEMPTS קריאות', async () => {
		let calls = 0;
		const result = await insertWithBump('2026-08-22T14:34:25.666Z', async () => {
			calls++;
			return false;
		});
		assert.equal(result, null);
		assert.equal(calls, MAX_INSERT_ATTEMPTS);
	});

	test('9: חותמת שאינה ISO-Z ונדחית — null, קריאה אחת בדיוק (אין לולאה עקרה)', async () => {
		let calls = 0;
		const result = await insertWithBump('2026-08-16 13:10:02', async () => {
			calls++;
			return false;
		});
		assert.equal(result, null);
		assert.equal(calls, 1);
	});

	test('10: החותמת התחילית תפוסה דרך גבול-נשא (.999) — שתי הקריאות הבאות פנויות, מציל את ההודעה', async () => {
		const taken = new Set(['2026-08-22T10:00:00.999Z']);
		const result = await insertWithBump('2026-08-22T10:00:00.999Z', async (rd) => {
			if (taken.has(rd)) return false;
			taken.add(rd);
			return true;
		});
		assert.equal(result, '2026-08-22T10:00:01.000Z');
		assert.equal(taken.size, 2);
	});
});
