import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
	buildProxyHeaders,
	buildProxyPath,
	proxyWebhook,
	type ProxyFetcher
} from './webhookProxy.ts';

// אביגיל, ingest-worker diff-review, ממצא 4 🟡: הקובץ שכל מסירה אמיתית עוברת
// בו (`src/lib/server/ingest/index.ts`) לא היה מכוסה בכלל — לא בטסט ולא בשער.
// הלוגיקה הטהורה (סינון כותרות, קידוד הספק, אי-זריקה בכשל binding) חולצה
// לכאן כדי שאפשר יהיה לבדוק אותה בלי `$env/dynamic/private` (שחוסם את
// node --test כי הוא virtual module של SvelteKit/vite).

describe('buildProxyHeaders', () => {
	test('מסנן cookie, authorization, content-length, transfer-encoding', () => {
		const source = new Headers({
			cookie: 'session=abc',
			authorization: 'Bearer user-token',
			'content-length': '42',
			'transfer-encoding': 'chunked',
			'content-type': 'application/x-www-form-urlencoded'
		});
		const result = buildProxyHeaders(source, '1.2.3.4');
		assert.equal(result.has('cookie'), false);
		assert.equal(result.has('authorization'), false);
		assert.equal(result.has('content-length'), false);
		assert.equal(result.has('transfer-encoding'), false);
	});

	test('מעביר signature, content-type, x-forwarded-for — ומוסיף CF-Connecting-IP', () => {
		const source = new Headers({
			signature: 'sig123',
			'content-type': 'application/x-www-form-urlencoded',
			'x-forwarded-for': '203.0.113.9'
		});
		const result = buildProxyHeaders(source, '5.6.7.8');
		assert.equal(result.get('signature'), 'sig123');
		assert.equal(result.get('content-type'), 'application/x-www-form-urlencoded');
		assert.equal(result.get('x-forwarded-for'), '203.0.113.9');
		assert.equal(result.get('cf-connecting-ip'), '5.6.7.8');
	});
});

describe('buildProxyPath', () => {
	test('מקודד את שם הספק', () => {
		assert.equal(
			buildProxyPath('zadarma test', ''),
			'http://ingest.internal/api/webhook/zadarma%20test'
		);
	});

	test('שומר על ה-query string כמות שהיא', () => {
		assert.equal(
			buildProxyPath('zadarma', '?zd_echo=ping'),
			'http://ingest.internal/api/webhook/zadarma?zd_echo=ping'
		);
	});
});

describe('proxyWebhook', () => {
	test('הצלחה — מחזיר Response מקומי עם אותו סטטוס וגוף', async () => {
		const fakeBinding: ProxyFetcher = {
			async fetch() {
				return new Response('OK', {
					status: 200,
					headers: { 'X-Ingest-Worker': 'sms-inbox-ingest' }
				});
			}
		};
		const result = await proxyWebhook(fakeBinding, {
			provider: 'zadarma',
			method: 'POST',
			search: '',
			headers: new Headers(),
			clientIp: '1.2.3.4',
			body: null
		});
		assert.ok(result);
		assert.equal(result.status, 200);
		assert.equal(await result.text(), 'OK');
	});

	test('כישלון binding (זורק) ⇒ null, לא זורק החוצה', async () => {
		const brokenBinding: ProxyFetcher = {
			async fetch() {
				throw new Error('network down');
			}
		};
		const result = await proxyWebhook(brokenBinding, {
			provider: 'zadarma',
			method: 'POST',
			search: '',
			headers: new Headers(),
			clientIp: '1.2.3.4',
			body: null
		});
		assert.equal(result, null);
	});
});
