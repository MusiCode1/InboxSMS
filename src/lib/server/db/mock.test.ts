import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MockDB } from './mock.ts';
import type { Message } from '$lib/types';

const BASE_TIME = Date.now();

function msg(overrides: Partial<Message> = {}): Message {
	return {
		message: 'gate probe 445566',
		source: '972501111111',
		destination: '972559661922',
		receive_date: new Date(BASE_TIME).toISOString(),
		...overrides
	};
}

test('1: אותה הודעה פעמיים, receive_date שונה בשנייה -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(msg({ receive_date: new Date(BASE_TIME).toISOString() }), 'zadarma');
	await db.insertMessage(
		msg({ receive_date: new Date(BASE_TIME + 1000).toISOString() }),
		'zadarma'
	);
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('2: אותו שולח, טקסט שונה -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(
		msg({ message: 'text A', receive_date: new Date(BASE_TIME).toISOString() }),
		'zadarma'
	);
	await db.insertMessage(
		msg({ message: 'text B', receive_date: new Date(BASE_TIME + 1000).toISOString() }),
		'zadarma'
	);
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('3: אותו טקסט, שולח שונה -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(
		msg({ source: '972501111111', receive_date: new Date(BASE_TIME).toISOString() }),
		'zadarma'
	);
	await db.insertMessage(
		msg({ source: '972502222222', receive_date: new Date(BASE_TIME + 1000).toISOString() }),
		'zadarma'
	);
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('4: אותו טקסט, יעד שונה -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(
		msg({ destination: '972559661922', receive_date: new Date(BASE_TIME).toISOString() }),
		'zadarma'
	);
	await db.insertMessage(
		msg({ destination: '972559661933', receive_date: new Date(BASE_TIME + 1000).toISOString() }),
		'zadarma'
	);
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('5: אותו טקסט, ספק שונה -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(msg({ receive_date: new Date(BASE_TIME).toISOString() }), 'zadarma');
	await db.insertMessage(msg({ receive_date: new Date(BASE_TIME + 1000).toISOString() }), 'yemot');
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('6: אותה הודעה שעה אחרי -> 2 שורות', async () => {
	const db = new MockDB();
	await db.insertMessage(
		msg({ receive_date: new Date(BASE_TIME - 60 * 60 * 1000).toISOString() }),
		'zadarma'
	);
	await db.insertMessage(msg({ receive_date: new Date(BASE_TIME).toISOString() }), 'zadarma');
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
});

test('7: אי-רגרסיה בימות — שתי הודעות זהות בטקסט/שולח/יעד, receive_date שונה, באותה שנייה -> 2 שורות, מחזיר 2', async () => {
	const db = new MockDB();
	const a = msg({ receive_date: new Date(BASE_TIME).toISOString() });
	const b = msg({ receive_date: new Date(BASE_TIME + 500).toISOString() });
	const inserted = await db.insertMessages([a, b], 'yemot');
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
	assert.equal(inserted, 2);
});

test('8: insertMessages עם אותו source+receive_date+provider פעמיים -> 1 שורה', async () => {
	const db = new MockDB();
	const rd = new Date(BASE_TIME).toISOString();
	const a = msg({ receive_date: rd });
	const b = msg({ receive_date: rd, message: 'different text' });
	await db.insertMessages([a, b], 'yemot');
	const all = await db.getAllMessages();
	assert.equal(all.length, 1);
});

test('9: insertMessage פעמיים עם אותה receive_date ואותו שולח, טקסט שונה -> 2 שורות, השנייה +1ms', async () => {
	const db = new MockDB();
	const rd = new Date(BASE_TIME).toISOString();
	await db.insertMessage(msg({ receive_date: rd, message: 'text A' }), 'zadarma');
	await db.insertMessage(msg({ receive_date: rd, message: 'text B' }), 'zadarma');
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
	const second = all.find((m) => m.message === 'text B');
	assert.equal(second?.receive_date, new Date(BASE_TIME + 1).toISOString());
});

test('10: insertMessage ארבע פעמים עם אותו תוכן וחותמות שונות -> 4 שורות', async () => {
	const db = new MockDB();
	for (let i = 0; i < 4; i++) {
		await db.insertMessage(msg({ receive_date: new Date(BASE_TIME + i * 1000).toISOString() }), 'zadarma');
	}
	const all = await db.getAllMessages();
	assert.equal(all.length, 4);
});

test('11: insertMessages (ימות) עם אותה רשימה בדיוק פעמיים -> סה"כ שורות = אורך הרשימה, השנייה מחזירה 0', async () => {
	const db = new MockDB();
	const a = msg({ receive_date: new Date(BASE_TIME).toISOString() });
	const b = msg({ receive_date: new Date(BASE_TIME + 500).toISOString() });
	await db.insertMessages([a, b], 'yemot');
	const second = await db.insertMessages([a, b], 'yemot');
	const all = await db.getAllMessages();
	assert.equal(all.length, 2);
	assert.equal(second, 0);
});
