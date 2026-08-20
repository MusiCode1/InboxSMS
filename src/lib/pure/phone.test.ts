import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	digitsOnly,
	nationalNumber,
	toLocalPhone,
	toInternationalPhone,
	phoneMatches,
	looksLikePhone
} from './phone.ts';

describe('nationalNumber', () => {
	test('מצמצם כל פורמט לאותו מספר לאומי', () => {
		for (const input of [
			'972559661922',
			'0559661922',
			'559661922',
			'+972-55-966-1922',
			'972-055-9661922'
		]) {
			assert.equal(nationalNumber(input), '559661922', `נכשל על ${input}`);
		}
	});

	test('עמיד לערך מספרי — התיעוד מגדיר dest כ-int', () => {
		assert.equal(nationalNumber(972559661922), '559661922');
	});

	test('ערך ריק/לא-מספרי מחזיר מחרוזת ריקה', () => {
		assert.equal(nationalNumber(''), '');
		assert.equal(nationalNumber(null), '');
		assert.equal(nationalNumber(undefined), '');
		assert.equal(nationalNumber('abc'), '');
	});
});

describe('המרה לשני הכיוונים', () => {
	test('מקומי ↔ בינלאומי', () => {
		assert.equal(toLocalPhone('972559661922'), '0559661922');
		assert.equal(toInternationalPhone('0559661922'), '972559661922');
	});

	test('אידמפוטנטי — המרה לאותו פורמט לא משנה', () => {
		assert.equal(toLocalPhone('0559661922'), '0559661922');
		assert.equal(toInternationalPhone('972559661922'), '972559661922');
	});

	test('הלוך ושוב מחזיר את המקור', () => {
		assert.equal(toLocalPhone(toInternationalPhone('0559661922')), '0559661922');
		assert.equal(toInternationalPhone(toLocalPhone('972559661922')), '972559661922');
	});

	test('קלט ריק לא מייצר "0" או "972"', () => {
		assert.equal(toLocalPhone('abc'), '');
		assert.equal(toInternationalPhone(''), '');
	});
});

describe('phoneMatches', () => {
	test('מתאים בין פורמט בינלאומי למקומי — הבאג המקורי', () => {
		assert.equal(phoneMatches('972559661922', '0559661922'), true);
		assert.equal(phoneMatches('0559661922', '972559661922'), true);
	});

	test('מנרמל גם את הצד השואל — אי אפשר לשכוח', () => {
		assert.equal(phoneMatches('972559661922', '+972-55-966-1922'), true);
	});

	test('לא מתאים למספר אחר', () => {
		assert.equal(phoneMatches('972559661922', '0515131038'), false);
	});

	test('סיומת קצרה מדי לא תופסת', () => {
		assert.equal(phoneMatches('972559661922', '922'), false);
	});

	test('צד ריק לעולם לא מתאים', () => {
		assert.equal(phoneMatches('972559661922', ''), false);
		assert.equal(phoneMatches('', '0559661922'), false);
	});
});

describe('looksLikePhone', () => {
	test('מבחין בין מספר לטקסט חופשי', () => {
		assert.equal(looksLikePhone('0559661922'), true);
		assert.equal(looksLikePhone('972559661922'), true);
		assert.equal(looksLikePhone('אימות'), false);
		assert.equal(looksLikePhone('123'), false);
	});
});

describe('digitsOnly', () => {
	test('משאיר ספרות בלבד ושורד ערכים לא-מחרוזתיים', () => {
		assert.equal(digitsOnly('+972-55-966-1922'), '972559661922');
		assert.equal(digitsOnly(null), '');
		assert.equal(digitsOnly(51), '51');
	});
});
