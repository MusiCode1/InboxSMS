import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { formatPhone } from './phone.ts';

/**
 * טסט-פינים: מקבע את ההתנהגות הקיימת של `formatPhone` (תצוגה, חד-כיוונית),
 * כדי ש"ניקוי" עתידי לא יחליף אותה ב-`toLocalPhone` וישבור תצוגה בשקט
 * (ראה §9 ש"פ 2 בבריף — 'Bit4U' → '04' הוא הבאג שנתפס).
 */
describe('formatPhone — טסט-פינים', () => {
	test('972/+972 → 0', () => {
		assert.equal(formatPhone('972559661922'), '0559661922');
		assert.equal(formatPhone('+972559661922'), '0559661922');
	});

	test('אידמפוטנטי — מספר מקומי לא משתנה', () => {
		assert.equal(formatPhone('0559661922'), '0559661922');
	});

	test('sender-ID אלפאנומרי נשאר כפי שהוא', () => {
		assert.equal(formatPhone('Bit4U'), 'Bit4U');
		assert.equal(formatPhone('WhatsApp'), 'WhatsApp');
	});

	test('מספר זר לא מקבל אפס מוביל', () => {
		assert.equal(formatPhone('12125551234'), '12125551234');
	});
});
