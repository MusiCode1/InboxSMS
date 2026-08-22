/**
 * בדיקת-חיווט ל-`D1MessageStore.insertMessage` מול D1 **אמיתי** (miniflare, בזיכרון).
 *
 * למה קיים: האילוץ `UNIQUE(source, receive_date, provider)` חל גם על זדרמה, ושם הוא
 * בולע — שתי מסירות שנוחתות באותה מילישנייה חולקות `source` ו-`receive_date`.
 * דרך HTTP אי אפשר לכפות התנגשות כזאת (`receive_date` נגזר מהשעון בזמן הפרסור),
 * ולכן שער מבוסס-curl **אינו יכול** לכסות את המסלול הזה. כאן קוראים ל-store ישירות
 * עם חותמת קבועה, וההתנגשות דטרמיניסטית.
 *
 * מריצים: `node dev/probe-bump.mjs` (מתוך שורש הריפו — צריך את node_modules).
 * מדפיס שורה אחת `PROBE_BUMP: rows=<n> dates=<ms,ms,…> dropped=<yes|no>` ויוצא 0.
 *
 * ה-base מדפיס `rows=1 dates=000 dropped=no` — ההודעה השנייה נבלעת **בשקט**.
 * אחרי הסלייס: `rows=3 dates=000,001,002 dropped=yes` — שלוש נשמרות
 * (MAX_INSERT_ATTEMPTS=3), והרביעית אינה נשמרת אבל **נרשמת** כ-`WEBHOOK_INSERT_DROPPED`.
 *
 * 🔴 `dropped` אינו קישוט: בלעדיו מימוש שמחזיר `null` בשקט — בלי שום ראיה שנשארת
 * מההודעה שנפלה — עובר את הבדיקה הזאת (אביגיל r2, ממצא 8).
 *
 * 🔴 היבוא של `d1.ts` מ-`../logger` חייב להיות **עם סיומת `.ts`**. הסקריפט הזה טוען
 * את `d1.ts` ב-node נקי, לא דרך Vite, ושם אין extension-resolution: בלי הסיומת
 * `ERR_MODULE_NOT_FOUND`, והשער מדווח `ERR` לצמיתות — בעוד `npm run check` נשאר ירוק.
 * נמדד (אביגיל r2, ממצא 1).
 */
import { Miniflare } from 'miniflare';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { D1MessageStore } from '../src/lib/server/db/d1.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RD = '2026-08-22T10:00:00.000Z';
const ATTEMPTS = 4; // אחד יותר מ-MAX_INSERT_ATTEMPTS — כדי לראות גם את הגבול

const mf = new Miniflare({
	modules: true,
	script: 'export default {};',
	d1Databases: { DB: ':memory:' }
});
const db = await mf.getD1Database('DB');
const schema = readFileSync(join(ROOT, 'migrations/0001_create_messages.sql'), 'utf8');
for (const stmt of schema.split(';').map((s) => s.trim()).filter(Boolean)) {
	await db.prepare(stmt).run();
}

// לוכדים את פלט הלוגר כדי לראות אם ההודעה שנפלה השאירה ראיה.
let dropped = false;
const realLog = console.log;
const realError = console.error;
// 🔴 גם `warn`: `logger.ts` ממפה רמה 40 ל-`console.warn`, ומימוש שרושם את הנפילה
// ב-`dbLogger.warn` היה נותן `dropped=no` — נפילה כוזבת (אביגיל r3, ממצא 4).
const realWarn = console.warn;
const watch = (orig) => (...args) => {
	if (args.some((a) => String(a).includes('WEBHOOK_INSERT_DROPPED'))) dropped = true;
	orig(...args);
};
console.log = watch(realLog);
console.error = watch(realError);
console.warn = watch(realWarn);

const store = new D1MessageStore(db);
for (let i = 0; i < ATTEMPTS; i++) {
	await store.insertMessage(
		{
			message: `probe-${i}`,
			source: '972500000001',
			destination: '972559661922',
			receive_date: RD
		},
		'zadarma'
	);
}

console.log = realLog;
console.error = realError;
console.warn = realWarn;

const { results } = await db.prepare('SELECT receive_date FROM messages ORDER BY id').all();
const dates = results.map((r) => String(r.receive_date).slice(20, 23)).join(',');
console.log(
	`PROBE_BUMP: rows=${results.length} dates=${dates} dropped=${dropped ? 'yes' : 'no'}`
);
await mf.dispose();
