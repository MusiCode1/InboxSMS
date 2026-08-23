import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
	ZADARMA_DEFAULT_ALLOWED_IPS,
	verifyZadarma,
	parseZadarma,
	zadarmaEcho,
	hasLoopbackIP
} from './zadarma.ts';
import type { IngestConfig } from './types.ts';

function sign(data: string, secret: string): string {
	return Buffer.from(createHmac('sha1', secret).update(data).digest('hex')).toString('base64');
}

const SECRET = 'test-secret';
const cfg: IngestConfig = {
	zadarmaSecret: SECRET,
	zadarmaAllowedIps: '1.2.3.4,5.6.7.8'
};

describe('verifyZadarma', () => {
	test('חתימה תקינה — מתקבל', () => {
		const result = '{"text":"hi"}';
		assert.equal(
			verifyZadarma(cfg, {
				signature: sign(result, SECRET),
				result,
				clientIp: '1.2.3.4',
				forwardedFor: null
			}),
			true
		);
	});

	test('חתימה שגויה — נדחה', () => {
		const result = '{"text":"hi"}';
		assert.equal(
			verifyZadarma(cfg, { signature: 'bogus', result, clientIp: '1.2.3.4', forwardedFor: null }),
			false
		);
	});

	test('חתימה חסרה — מתקבל (נעילת ההתנהגות הקיימת! אסור להדק)', () => {
		assert.equal(
			verifyZadarma(cfg, {
				signature: null,
				result: '{"text":"hi"}',
				clientIp: '1.2.3.4',
				forwardedFor: null
			}),
			true
		);
	});

	test('IP מחוץ לרשימה — נדחה', () => {
		assert.equal(
			verifyZadarma(cfg, {
				signature: null,
				result: null,
				clientIp: '9.9.9.9',
				forwardedFor: null
			}),
			false
		);
	});

	test('רשימה ריקה ⇒ נופל לברירת המחדל של זדרמה', () => {
		const cfgNoIps: IngestConfig = { zadarmaSecret: SECRET };
		const defaultIp = ZADARMA_DEFAULT_ALLOWED_IPS.split(',')[0];
		assert.equal(
			verifyZadarma(cfgNoIps, {
				signature: null,
				result: null,
				clientIp: defaultIp,
				forwardedFor: null
			}),
			true
		);
	});

	test('X-Forwarded-For גובר על clientIp — קדימות כמו בקוד הקיים', () => {
		assert.equal(
			verifyZadarma(cfg, {
				signature: null,
				result: null,
				clientIp: '9.9.9.9',
				forwardedFor: '1.2.3.4, 10.0.0.1'
			}),
			true
		);
	});

	test('secret לא מוגדר ⇒ בדיקת החתימה מדולגת כולה', () => {
		const cfgNoSecret: IngestConfig = { zadarmaAllowedIps: '1.2.3.4' };
		assert.equal(
			verifyZadarma(cfgNoSecret, {
				signature: 'anything',
				result: '{}',
				clientIp: '1.2.3.4',
				forwardedFor: null
			}),
			true
		);
	});
});

describe('hasLoopbackIP', () => {
	// אביגיל, ingest-worker diff-review, ממצא 2 🔴: ערך-הפיתוח של
	// ZADARMA_ALLOWED_IPS (127.0.0.1,::1) דוחה את זדרמה האמיתית בלי שום סימן.
	// אם הוא יגיע ל-Worker בייצור — זו אזהרה רועשת, לא שקט.
	test('127.0.0.1 ברשימה ⇒ true', () => {
		assert.equal(hasLoopbackIP(['127.0.0.1', '::1']), true);
	});

	test('::1 לבדו ⇒ true', () => {
		assert.equal(hasLoopbackIP(['::1']), true);
	});

	test('רשימת-ייצור אמיתית (IPs של זדרמה) ⇒ false', () => {
		assert.equal(hasLoopbackIP(ZADARMA_DEFAULT_ALLOWED_IPS.split(',')), false);
	});

	test('רשימה ריקה ⇒ false', () => {
		assert.equal(hasLoopbackIP([]), false);
	});
});

describe('parseZadarma', () => {
	function form(fields: Record<string, string>): FormData {
		const f = new FormData();
		for (const [k, v] of Object.entries(fields)) f.set(k, v);
		return f;
	}

	test('event≠SMS → null', () => {
		assert.equal(parseZadarma(form({ event: 'OTHER' })), null);
	});

	test('result חסר → null', () => {
		assert.equal(parseZadarma(form({ event: 'SMS' })), null);
	});

	test('result אינו JSON תקין → null', () => {
		assert.equal(parseZadarma(form({ event: 'SMS', result: '{not json' })), null);
	});

	test('חסר caller_id → null', () => {
		assert.equal(
			parseZadarma(form({ event: 'SMS', result: JSON.stringify({ text: 'hi' }) })),
			null
		);
	});

	test('פרסור תקין', () => {
		const msg = parseZadarma(
			form({
				event: 'SMS',
				result: JSON.stringify({
					text: 'שלום',
					caller_id: '972501111111',
					caller_did: '972559661922'
				})
			})
		);
		assert.ok(msg);
		assert.equal(msg?.message, 'שלום');
		assert.equal(msg?.source, '972501111111');
		assert.equal(msg?.destination, '972559661922');
		assert.match(msg?.receive_date ?? '', /^\d{4}-\d{2}-\d{2}T/);
	});
});

describe('zadarmaEcho', () => {
	test('zd_echo קיים — מחזיר תשובה עם ההד', async () => {
		const f = new FormData();
		f.set('zd_echo', 'ping-1');
		const res = zadarmaEcho(f);
		assert.ok(res);
		assert.equal(await res?.text(), 'ping-1');
	});

	test('בלי zd_echo — null', () => {
		assert.equal(zadarmaEcho(new FormData()), null);
	});
});
