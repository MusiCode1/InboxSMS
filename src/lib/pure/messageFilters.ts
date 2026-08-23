import type { StoredMessage } from '../types.ts';
import { nationalNumber, phoneMatches } from './phone.ts';
import { DEFAULT_TIMEZONE, parseServerDate } from './datetime.ts';

export interface MessageFilter {
	/** מספר היעד. כל פורמט — ההשוואה דו-כיוונית. */
	dest?: string | null;
	/** מספר השולח. כל פורמט. **לא** חיפוש טקסט — מחוץ ל-scope. */
	sender?: string | null;
	/** חלון בשניות אחורה מ-`now`. */
	sinceSeconds?: number;
	limit?: number;
	now?: number;
	timeZone?: string;
}

export function filterMessages(rows: StoredMessage[], opts: MessageFilter): StoredMessage[] {
	const tz = opts.timeZone ?? DEFAULT_TIMEZONE;
	let out = rows;

	// מספר בלי ספרות הוא בקשה שגויה — **נכשלים סגור**, לא מחזירים את הכול.
	if (opts.dest != null && opts.dest !== '') {
		out = nationalNumber(opts.dest)
			? out.filter((m) => phoneMatches(m.destination, opts.dest))
			: [];
	}
	if (opts.sender != null && opts.sender !== '') {
		out = nationalNumber(opts.sender) ? out.filter((m) => phoneMatches(m.source, opts.sender)) : [];
	}

	if (opts.sinceSeconds != null) {
		const cutoff = (opts.now ?? Date.now()) - opts.sinceSeconds * 1000;
		out = out.filter((m) => {
			const ts = parseServerDate(m.receive_date, tz);
			return Number.isFinite(ts) && ts >= cutoff;
		});
	}

	// מיון ב-JS ולא ב-SQL: מאז utc-timestamps כל receive_date ב-D1 הוא
	// ISO-8601 UTC אחיד, ו-`ORDER BY receive_date DESC` כבר היה נכון. המיון
	// כאן נשאר בכל זאת — כרשת-ביטחון, ומפני ש-`sinceSeconds` ממילא מפרש כל
	// חותמת עם parseServerDate בשורה שמעל.
	out = [...out].sort(
		(a, b) => parseServerDate(b.receive_date, tz) - parseServerDate(a.receive_date, tz)
	);

	if (opts.limit != null) out = out.slice(0, opts.limit);
	return out;
}
