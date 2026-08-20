import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { checkApiKey } from './apiKey.ts';

describe('checkApiKey', () => {
	test('11: לא מוגדר בשרת ⇒ unconfigured', () => {
		assert.equal(checkApiKey(undefined, null, null), 'unconfigured');
		assert.equal(checkApiKey('   ', null, null), 'unconfigured');
	});

	test('12: מפתח נכון בכל אחת מהצורות ⇒ ok', () => {
		assert.equal(checkApiKey('k', 'Bearer k', null), 'ok');
		assert.equal(checkApiKey('k', null, 'k'), 'ok');
		assert.equal(checkApiKey('k', 'bearer k', null), 'ok');
	});

	test('13: מפתח חסר/שגוי ⇒ unauthorized', () => {
		assert.equal(checkApiKey('k', null, null), 'unauthorized');
		assert.equal(checkApiKey('k', 'Bearer x', null), 'unauthorized');
		assert.equal(checkApiKey('k', null, ''), 'unauthorized');
	});

	test('14: רווחים נחתכים', () => {
		assert.equal(checkApiKey('k', 'Bearer  k  ', null), 'ok');
	});
});
