import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { isDebugOn } from './debugFlags.ts';

describe('isDebugOn', () => {
	test("1: '1' -> true", () => {
		assert.equal(isDebugOn('1'), true);
	});

	test('2: undefined -> false', () => {
		assert.equal(isDebugOn(undefined), false);
	});

	test("3: '' -> false", () => {
		assert.equal(isDebugOn(''), false);
	});

	test("4: '0' -> false", () => {
		assert.equal(isDebugOn('0'), false);
	});

	test("5: 'true' -> false", () => {
		assert.equal(isDebugOn('true'), false);
	});

	test("6: ' 1' ו-'1 ' -> false (רווח אינו מנוקה — במכוון)", () => {
		assert.equal(isDebugOn(' 1'), false);
		assert.equal(isDebugOn('1 '), false);
	});

	test("7: '11' -> false", () => {
		assert.equal(isDebugOn('11'), false);
	});
});
