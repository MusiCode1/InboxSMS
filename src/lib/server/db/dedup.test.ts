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
});
