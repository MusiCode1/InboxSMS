import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	buildQuery,
	signRequest,
	buildSignedRequest,
	ZADARMA_API_BASE
} from './zadarma-signature.ts';

const KEY = 'testkey';
const SECRET = 'testsecret';

describe('buildQuery', () => {
	test('ממוין לפי מפתח', () => {
		assert.equal(buildQuery({ b: '2', a: '1' }), 'a=1&b=2');
	});

	test('רווח הוא + ולא %20 — כמו http_build_query', () => {
		assert.equal(buildQuery({ x: 'a b' }), 'x=a+b');
	});
});

describe('signRequest', () => {
	test('וקטור ידוע — נועל את האלגוריתם מפני drift', () => {
		// base64(hex(hmac_sha1("/v1/info/balance/format=json" + md5("format=json"), secret)))
		assert.equal(
			signRequest('/v1/info/balance/', 'format=json', SECRET),
			'ODEyZGUyNzU3Y2YyYTkwYWJjNjdhNmE4ZGY0NTM3YzZkZDZmYTdlYw=='
		);
	});

	test('שינוי בנתיב משנה את החתימה', () => {
		assert.notEqual(
			signRequest('/v1/info/balance/', 'format=json', SECRET),
			signRequest('/info/balance/', 'format=json', SECRET)
		);
	});
});

describe('buildSignedRequest — הבאג שנשרפנו עליו', () => {
	test('🔴 הנתיב שנחתם זהה לנתיב שנשלח, כולל /v1', () => {
		const r = buildSignedRequest('/v1/direct_numbers/', {}, KEY, SECRET);
		const path = new URL(r.url).pathname; // /v1/direct_numbers/
		assert.ok(
			r.signedPayloadPrefix.startsWith(path),
			`נחתם "${r.signedPayloadPrefix}" אבל נשלח "${path}"`
		);
	});

	test('מתודה בלי /v1 נזרקת מיד ולא מגיעה לרשת', () => {
		assert.throws(
			() => buildSignedRequest('/direct_numbers/', {}, KEY, SECRET),
			/must include the API version/
		);
	});

	test('format=json נוסף לחתימה ולא רק ל-URL', () => {
		const r = buildSignedRequest('/v1/direct_numbers/', {}, KEY, SECRET);
		assert.ok(r.signedPayloadPrefix.includes('format=json'));
		assert.ok(r.url.includes('format=json'));
	});

	test('כותרת ההרשאה היא key:signature', () => {
		const r = buildSignedRequest('/v1/info/balance/', {}, KEY, SECRET);
		assert.equal(r.authorization, `${KEY}:${signRequest('/v1/info/balance/', 'format=json', SECRET)}`);
	});

	test('הבסיס אינו נושא את הגרסה', () => {
		assert.equal(ZADARMA_API_BASE, 'https://api.zadarma.com');
	});
});
