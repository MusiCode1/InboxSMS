/**
 * בדיקת-נכונות ל-`migrations/0002_*.sql` מול D1 **אמיתי** (miniflare, בזיכרון),
 * על נתונים **סינתטיים** — אפס נגיעה ב-D1 המקומי ואפס נתוני-משתמשת.
 *
 * למה קיים: 53 שורות ימות שב-D1 המקומי מכסות קיץ **וגם** חורף (28 מול 25 —
 * נמדד), אבל **לא** את ימי-המעבר עצמם: אין אף שורה ב-2025-10-26 או ב-2026-03-27.
 * לכן מיגרציה שמחשבת את יום-המעבר שבוע מוקדם מדי — או קובעת אותו כתאריך קשיח —
 * עוברת את סעיפים 2 ו-3 של השער על הנתונים האמיתיים. כאן הטווח נסרק **שעה-שעה**
 * סביב שני המעברים, בארבע שנים.
 *
 * מריצים: `node dev/probe-utc-migration.mjs` (משורש הריפו — צריך node_modules).
 * מדפיס שורה אחת ויוצא 0:
 *   `PROBE_UTC: bare=<n> mismatches=<n> iso_untouched=<n> idempotent=<yes|no> anchors=<k>/3 healed=<k>/3`
 * ה-base מדפיס `PROBE_UTC: ERR …` — אין `migrations/0002_*.sql` כלל.
 *
 * 🔴 `anchors` אינו כפילות של `mismatches`: `mismatches` משווה מול `parseServerDate`
 * שב-`src/lib/pure/datetime.ts`, ולכן מימוש ששובר את **שניהם** באותה טעות היה מקבל
 * `mismatches=0`. שלושת העוגנים הם ערכים קבועים בקוד הפרוב ואינם תלויים במאומת.
 * ולהפך — נמדד שמוטציית "יום-מעבר מוזז בשבוע" נותנת `anchors=3/3` ונתפסת **רק**
 * ע"י `mismatches`. שתי העמודות דרושות; אף אחת אינה מיותרת.
 *
 * 🔴 ה-`retry`: ה-proxy הסינכרוני של miniflare נכשל לפעמים ב-
 * `AssertionError: message?.id === id` — נמדד פעם אחת ב-21 הרצות, בשתי גרסאות node.
 * זו תקלת-תשתית ולא ממצא, ושורת-שער שנופלת ב-5% מההרצות היא רעש. **חריגה** נלכדת
 * ומנוסה שוב עד 3 פעמים; **תוצאה שגויה** (mismatches>0) מודפסת כמות שהיא ואינה מנוסה שוב.
 */
import { Miniflare } from 'miniflare';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const pad = (n) => String(n).padStart(2, '0');
const BARE = [];
for (let y = 2025; y <= 2028; y++) {
	// שעה-שעה סביב שני ימי-המעבר. הטווחים מכסים את כל התאריכים האפשריים של
	// "השישי שלפני יום ראשון האחרון במרץ" ושל "יום ראשון האחרון באוקטובר".
	for (const [m, d0, d1] of [
		[3, 23, 31],
		[10, 22, 31]
	]) {
		for (let d = d0; d <= d1; d++)
			for (let h = 0; h < 24; h++) BARE.push(`${y}-${pad(m)}-${pad(d)} ${pad(h)}:30:00`);
	}
	BARE.push(`${y}-01-15 12:00:00`, `${y}-07-15 12:00:00`);
}
BARE.push('2026-08-16 13:10:02'); // השורה שסעיף 3 של השער בודק

const ISO = ['2026-08-23T00:55:41.543Z', '2026-08-23T00:56:28.384Z'];

/**
 * תרחיש "‏נפרס לפני שהמיגרציה רצה": ‏הקוד החדש כבר ממיר בכתיבה, ‏משיכה אחת הספיקה
 * ‏להיכנס, ‏ועכשיו לכל שורה ערומה יש **‏תאום-ISO** ‏עם אותו `source` ‏ואותו `provider`.
 * ‏בלי שלב-הריפוי ה-`UPDATE` ‏מתנגש ב-`UNIQUE(source, receive_date, provider)` ‏ו**‏קורס** —
 * ‏והמיגרציה בייצור נכשלת בדיוק ברגע שהיא הכי דרושה. ‏הערכים קבועים, ‏לא נגזרים.
 */
const DUP = [
	['2026-07-04 09:15:00', '2026-07-04T06:15:00.000Z'], // IDT
	['2025-12-05 20:00:00', '2025-12-05T18:00:00.000Z'], // IST
	['2026-03-27 04:30:00', '2026-03-27T01:30:00.000Z'] //  יום המעבר, אחרי 03:00
];

/** ערכים קבועים — במכוון **לא** נגזרים מ-`datetime.ts`. */
const ANCHORS = [
	['2026-08-16 13:10:02', '2026-08-16T10:10:02.000Z'], // IDT, +3
	['2026-01-15 12:00:00', '2026-01-15T10:00:00.000Z'], // IST, +2
	['2025-07-15 12:00:00', '2025-07-15T09:00:00.000Z'] //  IDT, +3
];

/**
 * ‏מפצל קובץ-SQL ‏להצהרות. **‏לא** `sql.split(';')`: ‏נקודה-פסיק בתוך הערה (‏שורה או בלוק)
 * ‏או בתוך מחרוזת הייתה מייצרת נתח שאינו הצהרה, ‏ו-D1 ‏עונה עליו
 * `SQL code did not contain a statement` — ‏כלומר שורת-שער אדומה על מיגרציה
 * ‏**‏נכונה**. `wrangler` ‏עצמו מקלף הערות ‏ולכן הפער היה נשאר סמוי עד כאן
 * (‏אביגיל r1, ‏ממצא 1).
 */
function splitStatements(sql) {
	const out = [];
	let cur = '';
	for (let i = 0; i < sql.length; i++) {
		const c = sql[i];
		if (c === "'") {
			// ‏מחרוזת: ‏מעתיקים כמות שהיא, ‏כולל `''` ‏כתו-בריחה.
			cur += c;
			for (i++; i < sql.length; i++) {
				cur += sql[i];
				if (sql[i] === "'" && sql[i + 1] !== "'") break;
				if (sql[i] === "'") cur += sql[++i];
			}
			continue;
		}
		if (c === '/' && sql[i + 1] === '*') {
			// ‏הערת-בלוק. ‏בלי הענף הזה, ‏גרש שבתוך הערה (‏כמו ב-don't) ‏היה נופל
			// ‏לענף המחרוזת ‏ובולע את כל ההצהרות שאחריה (‏אביגיל r2, ‏ממצא 3).
			// ‏הענפים דיסיונקטיביים על התו הנוכחי ⇒ ‏הסדר ביניהם חסר-משמעות;
			// ‏מה שחסר היה ‏הענף עצמו (‏אביגיל r3, ‏ממצא 3).
			i += 2;
			while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i++;
			i++; // ‏ה-`/` ‏נבלע ע"י ה-`i++` ‏של הלולאה
			cur += ' ';
			continue;
		}
		if (c === '-' && sql[i + 1] === '-') {
			// ‏הערת-שורה: ‏נזרקת כולה, ‏כולל כל `;` ‏שבתוכה.
			while (i < sql.length && sql[i] !== '\n') i++;
			cur += '\n';
			continue;
		}
		if (c === ';') {
			if (cur.trim()) out.push(cur.trim());
			cur = '';
			continue;
		}
		cur += c;
	}
	if (cur.trim()) out.push(cur.trim());
	return out;
}

async function measure(migration, parseServerDate) {
	const mf = new Miniflare({
		modules: true,
		script: 'export default {};',
		d1Databases: { DB: ':memory:' }
	});
	try {
		const db = await mf.getD1Database('DB');
		const run = async (sql) => {
			for (const s of splitStatements(sql)) await db.prepare(s).run();
		};
		await run(readFileSync(join(ROOT, 'migrations/0001_create_messages.sql'), 'utf8'));

		const ins = db.prepare(
			'INSERT INTO messages (message, source, destination, receive_date, provider) VALUES (?, ?, ?, ?, ?)'
		);
		// `source` ייחודי לכל שורה: `UNIQUE(source, receive_date, provider)` היה בולע
		// שתי שעות-מקומיות שונות שנופלות על אותה UTC (השעה שאינה קיימת במעבר האביב).
		let i = 0;
		const stmts = [
			...BARE.map((rd) => ins.bind(`b${i}`, `s${i++}`, '972559661922', rd, 'yemot')),
			...ISO.map((rd) => ins.bind(`z${i}`, `s${i++}`, '972559661922', rd, 'zadarma')),
			// כל זוג חולק `source` — זה מה שהופך אותו להתנגשות.
			...DUP.flatMap(([bareRd, isoRd], k) => [
				ins.bind(`dup${k}`, `dup${k}`, '972559661922', bareRd, 'yemot'),
				ins.bind(`dup${k}`, `dup${k}`, '972559661922', isoRd, 'yemot')
			])
		];
		for (let k = 0; k < stmts.length; k += 500) await db.batch(stmts.slice(k, k + 500));

		const snapshot = async () => {
			const { results } = await db
				.prepare('SELECT source, receive_date FROM messages ORDER BY id')
				.all();
			return results.map((r) => `${r.source}=${r.receive_date}`).join('|');
		};

		await run(migration);
		const after1 = await snapshot();
		await run(migration); // הרצה שנייה — אידמפוטנטיות (§6.1 בפקודת-המשימה)
		const idempotent = (await snapshot()) === after1;

		const { results } = await db
			.prepare("SELECT source, receive_date FROM messages WHERE source NOT LIKE 'dup%' ORDER BY id")
			.all();
		const got = results.map((r) => String(r.receive_date));

		const healed = (
			await Promise.all(
				DUP.map(async ([, isoRd], k) => {
					const { results: r } = await db
						.prepare('SELECT receive_date FROM messages WHERE source = ?')
						.bind(`dup${k}`)
						.all();
					return r.length === 1 && String(r[0].receive_date) === isoRd;
				})
			)
		).filter(Boolean).length;

		let mismatches = 0;
		BARE.forEach((L, k) => {
			if (got[k] !== new Date(parseServerDate(L)).toISOString()) mismatches++;
		});
		const isoUntouched = ISO.filter((v, k) => got[BARE.length + k] === v).length;
		const anchors = ANCHORS.filter(([L, U]) => got[BARE.indexOf(L)] === U).length;

		return (
			`bare=${BARE.length} mismatches=${mismatches} iso_untouched=${isoUntouched}` +
			` idempotent=${idempotent ? 'yes' : 'no'} anchors=${anchors}/3 healed=${healed}/3`
		);
	} finally {
		await mf.dispose();
	}
}

const found = readdirSync(join(ROOT, 'migrations')).filter((f) => /^0002_.*\.sql$/.test(f));
if (found.length !== 1) {
	console.log(`PROBE_UTC: ERR migrations/0002_*.sql: נמצאו ${found.length} קבצים (צפוי 1)`);
	process.exit(0);
}
const migration = readFileSync(join(ROOT, 'migrations', found[0]), 'utf8');
const { parseServerDate } = await import(join(ROOT, 'src/lib/pure/datetime.ts'));

let last;
for (let attempt = 1; attempt <= 3; attempt++) {
	try {
		console.log(`PROBE_UTC: ${await measure(migration, parseServerDate)}`);
		process.exit(0);
	} catch (error) {
		last = error;
	}
}
console.log(`PROBE_UTC: ERR ${last instanceof Error ? last.message.split('\n')[0] : String(last)}`);
process.exit(0);
