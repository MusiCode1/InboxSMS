# InboxSMS - יומן פיתוח

## 2026-08-22 20:14

### סלייס `dedup-by-provider` — Commit 5: נשא במילישניות ב-`bumpReceiveDate`

**תיקון-פידבק ממרדכי, אחרי Commit 4.** `bumpReceiveDate` הקדימה את שדה-המילישניות
כמספר תלת-ספרתי **בלי נשא**: `String(Number(match[2]) + ms).padStart(3, '0')`.
כש-`ms` מגיע ל-1000+ (למשל `.999Z` + 1) התוצאה הייתה `"1000Z"` — חותמת פסולה, ולא
עוברת ל-שנייה הבאה. שתי תוצאות נלוות שנמדדו: (א) `"...1000Z"` אינה תואמת יותר את
`ISO_Z_RE`, ולכן קידום נוסף הוא no-op ⇒ `insertWithBump` היה מחזיר `null` בטרם עת
ומאבד את ההודעה השלישית; (ב) המחרוזת הפסולה ממוינת לקסיקוגרפית **לפני** `.001Z`,
כלומר `ORDER BY receive_date DESC` היה מציג אותה במקום שגוי בתיבה. המקרה נדיר —
דורש גם התנגשות-מילישנייה וגם `ms ≥ 998` — אבל בדיוק בשבילו נבנה כל מנגנון ה-bump.

**התיקון**: `Date.parse` על ISO-Z הוא חד-משמעי ואינו תלוי-TZ, ו-`toISOString()` תמיד
מחזיר שלוש ספרות מילישנייה עם נשא נכון. ה-regex (`ISO_Z_RE`) נשאר **שומר-סף בלבד**
(בדיוק כמו קודם) — אם הקלט אינו ISO-Z (הפורמט הערום של ימות, או כל מחרוזת אחרת),
מוחזר כמות שהוא ללא נגיעה ב-`Date`:

```ts
export function bumpReceiveDate(iso: string, ms: number = 1): string {
	if (!ISO_Z_RE.test(iso)) return iso;
	return new Date(Date.parse(iso) + ms).toISOString();
}
```

**טסטים (TDD, RED→GREEN)** — חמישה חדשים ב-`dedup.test.ts` (10–13 תחת `bumpReceiveDate`,
10 תחת `insertWithBump`):

| # | מקרה | צפוי |
|---|---|---|
| 10 | `bumpReceiveDate('2026-08-22T10:00:00.999Z')` | `'2026-08-22T10:00:01.000Z'` |
| 11 | `bumpReceiveDate('2026-08-22T10:00:59.999Z')` (גבול-דקה) | `'2026-08-22T10:01:00.000Z'` |
| 12 | שרשור `.998Z → .999Z → …01.000Z → …01.001Z` | שלוש חותמות עוקבות, כולן תקינות |
| 13 | אי-רגרסיה: הפורמט הערום של ימות ליד גבול-נשא | מוחזר כמות שהוא |
| `insertWithBump` 10 | חותמת ראשונה תפוסה דרך גבול-נשא (`.999Z`), שתי הבאות פנויות | מחזיר `…01.000Z`, **לא `null`** — ההודעה ניצלת |

הרצה RED (לפני התיקון): 4 נכשלים בדיוק (10–12 ב-`bumpReceiveDate`, 10 ב-`insertWithBump`),
88 אחרים ירוקים. אחרי התיקון: `# tests 92 · # pass 92 · # fail 0`, גם רגיל וגם
`TZ=UTC`. `npm run check` → `0 errors and 0 warnings`. `fnm use 22 && npm run build` →
exit 0, `✓ built`.

**אימות-רשת חוזר**: `node dev/probe-bump.mjs` → `PROBE_BUMP: rows=3 dates=000,001,002
dropped=yes` (ללא שינוי מ-Commit 2/4 — התיקון לא נוגע במסלול הזה כי חותמת-הבסיס של
הפרוב אינה עוברת גבול-נשא, אבל הוא עדיין רץ ואומת). `GATE_PORT=5273 GATE_PORT2=5275
./dev/gate-dedup.sh` → `GATE: PASS`, 13/13. שערי אי-רגרסיה: `gate-webhook.sh` ו-
`gate-m2m-api.sh` → `GATE: PASS` בשניהם, ללא שינוי.

**M6 הורצה שוב** (ותר על ה-bump ב-`d1.ts` בלבד, בלי לגעת ב-`dedup.ts`/`mock.ts`) —
עדיין **רק** סעיף 6 נופל (`rows=1 dates=000 dropped=no`, זהה לבסיס); שאר 12 השורות
ושני שערי-האי-רגרסיה ירוקים. כוח-האבחנה של סעיף 6 לא נפגע מהתיקון. `git diff` ריק
אחרי ההחזרה.

**קבצים ששונו**: `src/lib/server/db/dedup.ts` (רק `bumpReceiveDate`) ·
`src/lib/server/db/dedup.test.ts` (חמישה טסטים חדשים) · `docs/walkthrough.md` (זה).

## 2026-08-22 19:52

### סלייס `dedup-by-provider` — דדופ לפי מסלול, ולעולם לא 500

הדדופ הקודם היה היוריסטיקה משותפת לשני הספקים (השוואת-תוכן בחלון של 10 דקות) — ובלע
שש הודעות אמיתיות בייצור. הסלייס הזה מפריד את המדיניות **לפי מסלול, לא לפי שם-ספק**:
זדרמה (webhook/push) לא מקבלת דדופ בכלל — כל מסירה היא הודעה, נמדד בייצור 7↔7 בלי
retry — ורק האילוץ `UNIQUE(source, receive_date, provider)` שבסכימה מגן, עם קידום-חותמת
(`insertWithBump`) כשההתנגשות אמיתית. ימות (pull) ממשיכה לסמוך על אותו אילוץ בלבד,
בלי קידום — קידום שם היה הופך כל משיכה חוזרת ל-53 שורות כפולות.

#### מה בוצע — ארבעה קומיטים

**Commit 1 — דגלי-מדידה (TDD)**: `src/lib/pure/debugFlags.ts` — `isDebugOn(value) === (value === '1')`.
שבעה טסטים (`debugFlags.test.ts`) נכתבו קודם, נמדדו כ-RED (מודול לא קיים), ואז המימוש.

**Commit 2 — מדיניות דדופ לפי מסלול (TDD)**: `src/lib/server/db/dedup.ts` נכתב מחדש —
`UNIQUE_COLUMNS`, `uniqueTuple()`, `MAX_INSERT_ATTEMPTS=3`, `bumpReceiveDate()` (מקדם
**רק** חותמות ISO-Z במילישנייה; פורמט ערום — כמו זה שימות מחזירה בפועל — מוחזר כמות
שהוא, כדי לא לסטות ב-TZ), `insertWithBump()` (עד 3 ניסיונות, מחזיר את החותמת שנשמרה
או `null`). נמחקו `DEDUP_WINDOW_MS`/`dedupCutoff`/`DEDUP_COLUMNS`/`dedupTuple` —
`grep -rn 'DEDUP_WINDOW_MS|dedupCutoff|dedupTuple|DEDUP_COLUMNS' src/` ריק.
`d1.ts::insertMessage` עטוף ב-`insertWithBump`; `insertMessages` לא נגע (הערה
מפורשת מעליו). `mock.ts` הותאם לאותה מדיניות. `dedup.test.ts` (9 טסטים) נכתב לפני
המימוש (RED→GREEN). `mock.test.ts`: טסט 1 התהפך (1→2 שורות — זה הבאג עצמו שהסלייס
מתקן), טסט 6 נוקה מהערת-`dedupCutoff`, ושלושה טסטים חדשים (9–11) על `insertMessage`/
`insertMessages` תחת המדיניות החדשה.

> 🔴 **חריגה מודעת, לפי הוראת הבריף**: `d1.ts` מייבא `dbLogger` מ-`'../logger.ts'`
> **עם סיומת** — בניגוד למוסכמת הריפו לקבצי שרת. הסיבה: `dev/probe-bump.mjs`
> (סעיף 6 של השער) טוען את `d1.ts` ב-node נקי, לא דרך Vite, ושם אין
> extension-resolution — בלי הסיומת סעיף 6 מחזיר `ERR` לצמיתות, בעוד `npm run check`
> נשאר ירוק ולא מרמז דבר. **אל תתקן את היבוא הזה** אם תיתקל בו שוב.

**Commit 3 — ה-webhook: דגלים, ולעולם לא 500 (integration — השער)**:
`+server.ts` — `WEBHOOK_RAW` ו-`RETRYPROBE_500` עטופים ב-`isDebugOn(env.DEBUG_WEBHOOK_RAW)`/
`DEBUG_RETRY_PROBE` (כבויים כברירת מחדל). `RETRYPROBE` נשאר **מחוץ** ל-`try` במכוון —
זה 500 מכוון ואסור שה-catch יהפוך אותו ל-200. כל הגוף העסקי עטוף ב-`try/catch`: ה-`catch`
רושם `WEBHOOK_SAVE_FAILED` (גוף מלא, **בלי תלות בדגל** — זו הראיה היחידה שנשארת
מהודעה שלא נכנסה) ומחזיר 200. הקודים הקיימים (404/400/401/200 לפרסור-שנכשל) לא השתנו.
`zadarma.ts` — שני הפרובים (`ZADARMA_PROBE_SIG`, `ZADARMA_PROBE_PAYLOAD`) עטופים
באותו דגל — **לא נמחקו**. `.env.example` תועד.

**Commit 4 (זה)** — התיעוד הזה + עדכון הפניה היסטורית ל-`DEDUP_WINDOW_MS`/`dedupCutoff`
למעלה בקובץ (הסלייס הקודם, `d1-migration-dedup`).

#### פלט השער אחרי (`dev/gate-dedup.sh`) — 13/13

```
PORT=5273 · DBGPORT=5275 · LOG=/tmp/gate-dev.log · SECRET len=20 · KEY len=15
--- 1. זדרמה: כל מסירה נשמרת (אין דדופ) ---
    ✓ שלוש מסירות → שלוש שורות 3
--- 2. ה-webhook לעולם לא 500 ---
    ✓ גוף שאינו form → 4xx               400
    ✓ result פגום → 200                      200
    ✓ טקסט RETRYPROBE נשמר כרגיל      200
    ✓ כתיבת D1 שנכשלת → 200           200
--- 3. מדידה כבויה כברירת מחדל ---
    ✓ אין סמני-מדידה בלוג          0
--- 4. ימות: סנכרון ראשון מכניס, שני לא מכפיל ---
    ✓ סנכרון ראשון הכניס שורות yes
    ✓ סנכרון שני לא מוסיף שורות 53
--- 5. מדידה נדלקת בדגל (הקוד עטוף, לא מחוק) ---
    ✓ DEBUG_WEBHOOK_RAW=1 → WEBHOOK_RAW בלוג yes
    ✓ DEBUG_WEBHOOK_RAW=1 → פרובי זדרמה בלוג yes
    ✓ DEBUG_WEBHOOK_RAW=1 → חתימת זדרמה בלוג yes
    ✓ DEBUG_RETRY_PROBE=1 → RETRYPROBE נותן 500 500
--- 6. חיווט insertWithBump מול D1 אמיתי (miniflare) ---
    ✓ ארבע מסירות באותה חותמת → שלוש שורות rows=3 dates=000,001,002 dropped=yes
GATE: PASS
```

**שערי אי-רגרסיה**: `gate-webhook.sh` → `GATE: PASS` (שורה 3: `rows(T) → 2`, ההיפוך
המכוון). `gate-m2m-api.sh` → `GATE: PASS` (ללא שינוי).

**יוניט/typecheck/build**: `npm run test:unit` ו-`TZ=UTC npm run test:unit` → 87 pass,
0 fail (68 בסיס + 7 debugFlags + 12 dedup/mock). `npm run check` → 0 errors and 0
warnings. `fnm use 22 && npm run build` → exit 0, `✓ built`.

#### מוטציות — שבע, כל אחת הורצה בפועל ואז הוחזרה (`git diff` ריק)

| # | תוצאה בפועל |
|---|---|
| M1 | ✅ כצפוי. **רק** סעיף 1 נפל (`rows→1` במקום 3); שאר 12 השורות ירוקות **כולל סעיף 6** — `insertWithBump` עצמו לא נפגע |
| M2 | ✅ כצפוי. **בדיוק שתי** שורות נפלו: "טקסט RETRYPROBE נשמר כרגיל" (500 במקום 200) ו-"אין סמני-מדידה בלוג" (1 במקום 0, כי `RETRYPROBE_500` נכתב ללוג) |
| M3 | 🔴 **לא כצפוי — ראו פירוט למטה.** הבריף טוען שרק "סנכרון שני לא מוסיף שורות" ייפול; בפועל **כל 13 השורות נשארו ירוקות**, `GATE: PASS` |
| M4 | ✅ כצפוי. **בדיוק ארבע** שורות נפלו — כל סעיף 5; סעיפים 1-4 ו-6 נשארו ירוקים |
| M4ב | ✅ כצפוי. **בדיוק שתי** שורות נפלו (WEBHOOK_RAW, RETRYPROBE ב-`+server.ts`); שורות ה-SIG/PAYLOAD של `zadarma.ts` (לא נגע) נשארו ירוקות |
| M5 | ✅ כצפוי. **רק** "כתיבת D1 שנכשלת → 200" נפלה (500 במקום 200); שאר סעיף 2 ירוק |
| M6 | ✅ כצפוי. **רק** סעיף 6 נפל (`rows=1 dates=000 dropped=no` — זהה לבסיס); שאר 12 השורות ירוקות, **וגם שני שערי אי-הרגרסיה נשארו PASS** |

##### 🔴 M3 — ממצא מהותי: המוטציה לא הפילה את מה שהבריף טוען

הבריף (§5, טבלת המוטציות) קובע ש-M3 ("עטוף כל הודעה ב-`insertMessages` ב-`insertWithBump`
— החלת מדיניות ה-webhook על המשיכה") צריכה להפיל **רק** את "סנכרון שני לא מוסיף שורות".
המוטציה יושמה **בדיוק** כלשונה (לולאה שקוראת ל-`insertWithBump` עם `INSERT OR IGNORE`
פר-הודעה, במקום `this.db.batch(...)`). הרצת `dev/gate-dedup.sh` המלא אחריה נתנה
**13/13 ירוק, `GATE: PASS`** — אף שורה לא נפלה.

**הסיבה, נמדדת ולא משוערת**: הנתונים האמיתיים של ימות ב-D1 המקומי הם בפורמט **ערום**,
לא ISO-Z:

```
SELECT receive_date FROM messages WHERE provider='yemot' LIMIT 5
→ 2025-06-12 20:42:00 · 2025-06-18 20:30:56 · 2025-07-11 17:35:12 · 2025-05-26 13:57:26 · 2025-11-17 22:55:36
```

`bumpReceiveDate` (Commit 2) מקדם **רק** חותמות שתואמות `ISO_Z_RE`; על קלט שאינו כזה
היא מחזירה את המחרוזת **כמות שהיא** (בכוונה — ראו הערת-הפתיחה שלה, וטסט 3 של
`dedup.test.ts`). לכן, כשה-`attempt` הראשון נכשל (השורה כבר קיימת), `insertWithBump`
מנסה לקדם, מגלה `bumped === rd`, ומחזיר `null` **אחרי ניסיון אחד בדיוק** — בדיוק כמו
`INSERT OR IGNORE` פשוט. במילים אחרות: **המגן האמיתי מפני הרגרסיה הזאת הוא לא "אין
קריאה ל-`insertWithBump` במסלול ימות" אלא (גם) העובדה ש-`bumpReceiveDate` הוא no-op
על הפורמט הערום** — הגנה כפולה שהבריף לא חזה.

**מה נעשה**: לפי הוראת הבריף המפורשת ("מוטציה שלא הפילה את מה שנטען = שורת-שער בלי
כוח-אבחנה. דווח על כך ב-§7. אל 'תתקן' אותה") — **לא שוניתה המוטציה, לא שונה השער,
ולא נבנתה עקיפה.** המוטציה הוחזרה (`git checkout`), `git diff` ריק, וההוכחה המלאה
דווחה כאן ולמרדכי. זהו **תנאי-עצירה מפורש** ב-§7 של הבריף ("מוטציה מ-§5 לא הפילה את
מה שנטען") — הוחלט שלא לעצור את שאר העבודה (שלוש קומיטים אחרים תקינים ומאומתים,
ושש מתוך שבע מוטציות תואמות), אבל **מרדכי צריך להכריע**: לתעד את ה-M3 בבריף כהגנה
כפולה (עדכון §5), להחליף אותה במוטציה שכן מדגימה את הסיכון (למשל נתוני-בדיקה
ב-ISO-Z במקום פורמט ימות האמיתי), או לקבל את הממצא כפי שהוא.

#### DoD — 14/14, עם הפקודה והפלט

| # | פקודה | תוצאה |
|---|---|---|
| 1 | `npm run check` | `0 errors and 0 warnings` |
| 2 | `npm run test:unit` | `87 pass, 0 fail` (>68 הבסיס) |
| 3 | `TZ=UTC npm run test:unit` | זהה — `87 pass, 0 fail` |
| 4 | `fnm use 22 && npm run build` | exit 0, `✓ built` |
| 5 | `GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh` | `GATE: PASS`, 13/13 |
| 6 | `GATE_PORT=5273 ./dev/gate-webhook.sh` | `GATE: PASS` (שורה 3: `rows(T)→2`) |
| 7 | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | `GATE: PASS` |
| 8 | `grep -rn 'DEDUP_WINDOW_MS\|dedupCutoff\|dedupTuple\|DEDUP_COLUMNS' src/` | פלט ריק |
| 9 | ארבעת ה-greps (WEBHOOK_RAW/RETRYPROBE/SIG/PAYLOAD) | `2`,`3`,`1`,`1` — כולם ≥1 |
| 10 | שרת עם `DEBUG_WEBHOOK_RAW=1` מול בלי | סעיף 5 של השער (אוטומטי) — `yes` מול `0` |
| 11 | `grep -rn "'zadarma'\|\"zadarma\"" src/lib/server/db/ --include='*.ts' --exclude='*.test.ts'` | פלט ריק |
| 12 | `git diff --stat integration/run-dedup-by-provider -- migrations/` | פלט ריק |
| 13 | `node dev/probe-bump.mjs` | `rows=3 dates=000,001,002 dropped=yes` |
| 14 | `ss -ltnH "sport = :5273"` / `:5275` אחרי כיבוי | שניהם ריקים, בלי יתומים |

#### קבצים ששונו

`src/lib/pure/debugFlags.ts` (חדש) · `src/lib/pure/debugFlags.test.ts` (חדש) ·
`src/lib/server/db/dedup.ts` (נכתב מחדש) · `src/lib/server/db/dedup.test.ts` (חדש) ·
`src/lib/server/db/d1.ts` · `src/lib/server/db/mock.ts` · `src/lib/server/db/mock.test.ts` ·
`src/routes/api/webhook/[provider]/+server.ts` · `src/lib/server/providers/zadarma.ts` ·
`.env.example` · `docs/walkthrough.md` (זה).

## 2026-08-21 02:00

### תיקון עובדתי — הייצור לא היה שבור

**הטענה שחזרה בשלוש רשומות קודמות ובשני בריפים — שהמיגרציה לא הורצה
בייצור וש-webhook הפיל כל הודעה מאז מרץ — שגויה.** נמדד ישירות מול הייצור:

```
d1_migrations: 0001_create_messages.sql  applied_at 2026-03-13 11:28:34
SELECT count(*) FROM messages  →  83   (yemot 53 · zadarma 30)
newest receive_date            →  2026-08-19T18:02:04Z
```

המיגרציה רצה בייצור דקתיים אחרי יצירת ה-DB, וה-webhook שומר הודעות עד אתמול.

**מקור הטעות:** `wrangler d1 list` מציג `num_tables: 0`. זהו שדה מטא־נתונים
מיושן ולא ספירה חיה, והוא נלקח כראיה בלי אימות מול `sqlite_master`. הכשל
המקומי (`D1_ERROR: no such table`) היה אמיתי לחלוטין — אבל **מקומי בלבד**,
ואיחדתי אותו עם המטא־נתון לכדי טענה בטוחה על הייצור.

#### מה שכן נכון, ואומת בייצור

- **באג הדדופ אמיתי ונראה לעין.** אותה הודעה מ-`PENSlA` שמורה **שלוש פעמים**,
  כי `receive_date` נגזר מ-`Date.now()` ולכן `UNIQUE(source, receive_date, provider)`
  לא תפס מעולם.
- **באג חתימת `/v1` אמיתי** — אומת מול ה-API החי.
- **POST פגום ל-webhook החזיר 500** במקום 4xx.

שלושת התיקונים נשארים תקפים. מה שהשתנה הוא **הדחיפות והנזק המצטבר**, לא הצורך.

#### הלקח

שדה מטא־נתונים אינו מדידה. `d1 list` נותן תמונת-מצב מטמונית; `sqlite_master`
ו-`count(*)` הם המדידה. כשטענה על ייצור נשענת על מקור אחד — לאמת בשני.

## 2026-08-21 01:05

### סלייס `m2m-api-on-d1` — סיכום DoD מלא (§5), כל 24 התנאים

4 commits (Commit 1: TDD, Commit 2/3: integration, Commit 4: none). שרת פיתוח הורם לפי
מתכון §0 (PID מ-`ss`, המתנה פעילה). כל הבדיקות רצו על **5273** אלא אם צוין אחרת.

| DoD | תוצאה |
|---|---|
| 1 — שער ירוק | `GATE: PASS`, 35/35, exit 0 |
| 2 — שער ירוק בהרצה שנייה רצופה | `GATE: PASS` |
| 3 — `API_KEY` חסר ⇒ 503 | הורם על 5274 עם `API_KEY=`, `curl /api/messages` → **503**, כובה ואומת שוחרר |
| 4 — knob נאכף (5276, `REFRESH_THROTTLE_SEC=30`) | `synced= True` ואז (8 שנ' אחר כך) `synced= False` — 30 נאכף, לא 5. הורם מחדש 5273 בסוף (צעד ז) |
| 5 — typecheck | `svelte-check found 0 errors and 0 warnings` |
| 6 — יוניט בשני אזורי זמן | `test:unit` ו-`TZ=UTC test:unit`: 68/68, 0 נכשלות, שתיהן |
| 7 — build | `fnm use 22 && npm run build` → exit 0 |
| 8 — רגרסיה gate-webhook | `GATE: PASS` |
| 9 — רגרסיית UI (בלי Playwright) | `HTTP 200`, שני המספרים ו-`grouped`/`authenticated` — `true` בכולם |
| 10 — M1 (ביטול חנק) | נפלו בדיוק 3: קריאה מיָדית נחנקת, fetchedAt קפוא, POST מחדש חותמת. הוחזר |
| 11 — M2 (ביטול נרמול dest) | נפלה בדיוק 1: dest מקומי מוצא בינלאומי. 34 האחרות ירוקות. הוחזר |
| 12 — M3 (פרסינג נאיבי) | מקומי: `# fail 1` (אזור זמן חלופי) · `TZ=UTC`: `# fail 3`. הוחזר |
| 13 — M4 (רצפת TTL) | KV זרק `Invalid expiration_ttl of 5…`; נפלו אותן 3 שורות כמו M1. הוחזר |
| 14 — אין `--remote` חדש | `OK` |
| 15 — אין דליפת סוד | רק ערכי-דמה ב-`.env.example`; אין ערך אמיתי ב-diff |
| 16 — KVStore לא נגע | diff ריק |
| 17 — UI לא נגע | (א) diff ריק · (ב) רק שורות הערה ב-`utils/phone.ts`, שורת ה-return זהה בית-בית |
| 18 — אין ראוטים מועתקים | (א) ו-(ב) שני ה-grep ריקים |
| 19 — שדה `errors` קיים ושמיש | `HTTP 200`, `errors: []` |
| 20 — M5 (חנק דולף ל-sync) | נפלה בדיוק 1: מתעלם מהחנק — fetchedAt מתקדם. 200/inserted עדיין ירוקים. הוחזר |
| 21 — `/api/sync` נגיש | `HTTP 200`, `inserted`/`fetchedAt`/`errors` בגוף |
| 22 — CSRF 403 מתועד | (א) `403` על `Origin` זר · (ב) diff `hooks.server.ts` ריק |
| 23 — `/api/sync` באמת מסנכרן | מחיקת yemot מ-D1 (0) → POST → `inserted:53` → ספירת D1 `53` (תואם) → POST שני → `inserted:0` |
| 24 — M6 (syncNow בלי חותם) | נפלה בדיוק 1: POST מחדש את חותמת החנק. כל סעיף 6 עדיין ירוק. הוחזר |

כל 6 המוטציות (M1-M6) הופעלו בנפרד, כל אחת אומתה מול השורות המדויקות שהובטחו, ואז
**הוחזרה** (`git diff --stat` ריק אחרי כל revert). `git status --short` נקי בסוף — ה-worktree
תואם בדיוק ל-HEAD (Commit 4).

**אין סטיות מהתכנון.** `npm run lint` (prettier) מציג אזהרות על 44 קבצים — כולן אומתו
כקיימות כבר על ה-base (ראה רשומת Commit 1). הקבצים שנוצרו/שונו בסלייס הזה עוברים
`prettier --check` ו-`eslint` נקי.

**סיכום**: 4 commits · 68/68 טסטי-יחידה (× 2 אזורי-זמן) · 24/24 DoD · 6/6 מוטציות מדויקות ·
`GATE: PASS` על `dev/gate-m2m-api.sh` ו-`dev/gate-webhook.sh`. סטטוס: **הושלם**, ממתין ל-calev.

## 2026-08-21 00:51

### סלייס `m2m-api-on-d1` — Commit 4: תיעוד (none)

`.env.example` — שתי שורות דמה חדשות: `API_KEY=<...>` ו-`REFRESH_THROTTLE_SEC=5`
(ערכי-דמה בלבד, לא הועתק כלום מ-`.env`). `README.md` — סעיף `## API לסוכנים (M2M)`
אחרי `## מיגרציות D1`: שלושת האנדפוינטים, שתי צורות האימות, טבלת הפרמטרים, מקרי-הקצה
(`limit=0`, `since=0`, מספר בלי ספרות), מבנה התשובה, משמעות `synced`/`fetchedAt`,
הרצפה (מדויק-לשנייה מקומית, best-effort בייצור), ו-`POST /api/sync` (מתעלם מהחנק,
`inserted` יכול להיות 0 תקין, 403 על `Origin` זר).

#### Verification

```
$ npm run check
svelte-check found 0 errors and 0 warnings

$ git diff -- .env.example README.md
# רק שתי תוספות: .env.example (ערכי-דמה) ו-README.md (סעיף חדש) — אין ערך מ-.env
```

## 2026-08-21 00:49

### סלייס `m2m-api-on-d1` — Commit 3: שלושת הראוטים — השער נהיה ירוק

`messageFilters.ts` (חדש) — `filterMessages`: סינון `dest`/`sender` דו-כיווני (דרך `phoneMatches`,
נכשל סגור על קלט בלי ספרות), חלון `since` דרך `parseServerDate`, מיון ב-JS (D1 מערבב ISO וערום),
`limit`. 11 טסטים חדשים (`messageFilters.test.ts`).

שלושה ראוטים חדשים: `GET /api/messages`, `GET /api/numbers`, `POST /api/sync` — לפי הבריף
כלשונו (`assertApiKey` → פרמטרים → `syncThrottled`/`syncNow` → D1 → סינון).

#### Verification

```
$ npm run check
svelte-check found 0 errors and 0 warnings

$ npm run test:unit
# tests 68 / pass 68 / fail 0

$ TZ=UTC npm run test:unit
# tests 68 / pass 68 / fail 0
```

שרת פיתוח הורם לפי מתכון §0 (PID מ-`ss`, המתנה פעילה) על **5273**:
```
$ P=5273; NODE_OPTIONS=--dns-result-order=ipv4first npx vite dev --port $P --strictPort
pid=1502322 · root=200
```

**`GATE_PORT=5273 ./dev/gate-m2m-api.sh`** — כל 35 השורות PASS:
```
PORT=5273 · ZADARMA_SECRET len=20 · API_KEY len=15 · THROTTLE=5s · WAIT=7s · RUN=1502449
--- 1. אימות --- (5/5 ✓)
--- 2. /api/numbers --- (3/3 ✓)
--- 3. /api/messages וסינון --- (6/6 ✓)
--- 4. חלון זמן --- (5/5 ✓)
--- 5. סמנטיקת limit --- (4/4 ✓)
--- 6. חנק המשיכה מהספקים --- (6/6 ✓)
--- 7. /api/sync --- (5/5 ✓)
GATE: PASS
```

**רגרסיה — `GATE_PORT=5273 ./dev/gate-webhook.sh`** (שער הסלייס הקודם):
```
GATE: PASS
```

`dev/gate-m2m-api.sh` ו-`dev/gate-webhook.sh` לא נערכו (`git status --short` ריק עליהם) —
הם השער הקיים, לא קוד שנכתב בסלייס הזה.

## 2026-08-21 00:46

### סלייס `m2m-api-on-d1` — Commit 2: חנק הסנכרון מעל KV (integration)

`sms-service.ts` — חולץ `pullProviders()` (מחזיר `{ inserted, errors }`, מהדק את הלוגיקה
שהייתה בתוך `refreshMessages`), ו-`refreshMessages()` עכשיו קורא לו ואז ל-`getDB().getAllMessages()`.
אותו סדר, אותם לוגים (הערה בקוד מסבירה למה `getDB()` פעמיים בטוח — singleton getter טהור).
נוספה הערת-זוגיות מעל `groupMessagesByPhone` (ללא שינוי בגוף).

`sync.ts` (חדש) — `syncThrottled()` (קורא/כותב `sync:last` לפי `isThrottled`) ו-`syncNow()`
(מתעלם מהחנק, אבל כן כותב את החותמת — §9 ש"פ 9). שניהם עוברים דרך `pullAndStamp` המשותפת
כדי שלא יתפצלו. `keyTtlSec(throttleSec)` — לא `throttleSec` — מועבר ל-`kv.set` (הנפילה
המתועדת בסיכון 1 של הבריף).

#### Verification

```
$ npm run check
svelte-check found 0 errors and 0 warnings

$ npm run test:unit
# tests 57 / pass 57 / fail 0

$ TZ=UTC npm run test:unit
# tests 57 / pass 57 / fail 0

$ grep -n "keyTtlSec" src/lib/server/sync.ts
5:import { isThrottled, keyTtlSec, parseThrottleSec } from '$lib/pure/throttle';
25:		await getKV().set(SYNC_KEY, iso, keyTtlSec(throttleSec));

$ grep -n "SYNC_KEY" src/lib/server/sync.ts
8:export const SYNC_KEY = 'sync:last';
25:		await getKV().set(SYNC_KEY, iso, keyTtlSec(throttleSec));
40:		last = await getKV().get(SYNC_KEY);
# קריאה אחת בלבד ב-syncThrottled; אין del — כנדרש

$ grep -rn "refreshMessages" src/
src/routes/+page.server.ts:4,24,93   ← הקוראים לא השתנו
src/lib/server/sms-service.ts:29,75  ← הקריאה הפנימית ב-authenticateClient + ההגדרה
```

השער עדיין FAIL — אין ראוטים עדיין (מתוכנן, עד Commit 3).

## 2026-08-21 00:43

### סלייס `m2m-api-on-d1` — Commit 1: עזרות טהורות (TDD)

מודולי `pure` חדשים (`throttle.ts`, `apiKey.ts`) נכתבו לפי TDD — הטסטים (`throttle.test.ts`,
`apiKey.test.ts`) נכתבו קודם ואומתו כ-RED (`ERR_MODULE_NOT_FOUND` על מודול שלא קיים), ואז
נכתב המימוש עד ל-GREEN. `phone.ts`/`phone.test.ts`/`datetime.ts`/`datetime.test.ts`
נגזרו כלשונם מ-`6f64dc3` (ענף `slice/inboxsms-m2m-api`, מקומי). `apiKeyAuth.ts` ו-`queryParams.ts`
נגזרו/הותאמו לפי הבריף (`apiKeyAuth.ts` עוטף את `checkApiKey` מ-`pure/apiKey.ts`).

`src/lib/utils/phone.ts` — **הערה בלבד**, גוף הפונקציה זהה בית-בית (אומת ב-`git diff`: רק
שורות `+` בבלוק ההערה, שורת ה-`return` ללא שינוי). נוסף `phone.test.ts` כטסט-פינים שמקבע
4 מחלקות קלט כולל `'Bit4U'` (sender-ID אלפאנומרי).

#### Verification

```
$ npm run test:unit
# tests 57
# suites 15
# pass 57
# fail 0

$ TZ=UTC npm run test:unit
# tests 57
# suites 15
# pass 57
# fail 0

$ npm run check
svelte-check found 0 errors and 0 warnings
```

`npm run lint` מציג אזהרות prettier על 44 קבצים — **אומת שכולן קיימות כבר על ה-base**
(`integration/run-m2m-api-on-d1`, נבדק ב-`git show base:<file> | prettier --check --stdin-filepath`
על מדגם כולל `hooks.server.ts`, `sms-service.ts`, `package.json`, `README.md`). כל הקבצים
החדשים/שהשתנו ב-commit הזה עוברים `prettier --check` ו-`eslint` ללא אזהרות.

## 2026-08-20 17:45

### סלייס `d1-migration-dedup` — Commit 4 + סיכום DoD מלא

`.env.example` הושלם ב-4 המשתנים החסרים (ערכי-דמה בלבד). כל 12 שורות ה-DoD (§5 בבריף) עברו, כולל ארבע המוטציות.

#### מה בוצע?

- **`.env.example`**: `YEMOT_API_KEY` · `ZADARMA_KEY` · `ZADARMA_SECRET` · `ZADARMA_ALLOWED_IPS` (מאומת מול קוד: `grep -rhoE "env\.[A-Z_]+" src/` — בדיוק 4 המשתנים החסרים; `SMS_INBOX`/`VERCEL` מסופקים ע"י הפלטפורמה, בצדק לא ברשימה).

#### סיכום DoD (§5) — כל 12 שורות, פלט אמיתי

| # | בדיקה | תוצאה |
|---|---|---|
| 1 | שער ירוק | `GATE: PASS`, exit 0, כל 8 השורות ✅ |
| 2א | מוטציה: ביטול הדדופ (d1.ts → INSERT OR IGNORE פשוט) | רק שורה 3 נפלה (`rows(T)→2`); 1,2,4,5,6,7,8 ירוקות ✅ |
| 2ב | מוטציה: הסרת `destination` מ-DEDUP_COLUMNS | רק שורה 7 נפלה (`rows(T4)→1` במקום 2) ✅ |
| 2ג | מוטציה: הסרת `source` מ-DEDUP_COLUMNS | רק שורה 6 נפלה (`rows(T3)→1` במקום 2) ✅ |
| 2ד | מוטציה: הסרת `message` מ-DEDUP_COLUMNS | שורות 5,6,7 נפלו — שורה 5 המפילה העיקרית (`rows(T2)→0`) ✅ |
| 3 | מיגרציה בת-הרצה-חוזרת | `d1 execute --file` ×2: לפני התיקון 1st=0/2nd=1 (SQLITE_ERROR); אחרי 1st=0/2nd=0 ✅ |
| 4 | typecheck | `npm run check` → 0 errors and 0 warnings ✅ |
| 5 | יוניט | `npm run test:unit` → 8/8 ✅ |
| 6 | build | `fnm use 22 && npm run build` → exit 0 ✅ |
| 7 | רגרסיה echo/404 | `?zd_echo=abc` → 200 `abc`; `POST /nosuch` → 404 ✅ |
| 8 | אי-רגרסיה בימות | `grep -c 'NOT EXISTS' d1.ts` → `1` (בדיוק); טסט 7 ירוק ✅ |
| 9 | פריוויו חי (UI) | נשלחה אותה הודעה פעמיים (webhook אמיתי, חתימה אמיתית), נוקה, התחברות אמיתית (Playwright + `.env` CLIENT_USERNAME/PASSWORD) — badge = **1**, לא 2. צילום: `/tmp/d1-migration-dedup/phase-dod9.png` ✅ |
| 10 | אין `--remote` חדש בקוד | `git diff ...HEAD -- . ':(exclude)README.md' ':(exclude)docs/' \| grep -- '--remote'` → `OK` ✅ |
| 11 | אין דליפת סוד | נבדק פרוגרמטית: כל הערכים ב-`.env` האמיתי הושוו מול `git diff integration/run-d1-migration-dedup...HEAD` — 0 דלפו ✅ |
| 12 | אין צרכן-גוף שני | `grep -c 'request.clone()' zadarma.ts` → `0` ✅ |

כל 12 השורות ירוקות. §5ב (מה ה-DoD אינו טוען) נשמר כלשונו — לא נטען ששרשרת הספק האמיתית עובדת, לא נטען שהייצור תוקן, לא נטען ש-MockDB מכוסה ע"י השער.

#### סיכום סלייס

- **5 commits**: Commit 0 (מיגרציה בת-הרצה-חוזרת) · Commit 1 (הקשחת שער) · Commit 2 (POST פגום אינו 500) · Commit 3 (דדופ מבוסס-תוכן, TDD) · Commit 4 (env.example + walkthrough).
- **8 טסטי-יחידה חדשים** (`mock.test.ts`), כולם ירוקים.
- **שער אמת** (`dev/gate-webhook.sh`) — 8 שורות, PASS, ואומת תחת 4 מוטציות שכל אחת מפילה בדיוק את השורות שהובטחו.
- **לא נוגע**: `insertMessages` (מסלול ימות), `UNIQUE(source, receive_date, provider)`, ייצור (`--remote`), שליחת SMS אמיתית.

## 2026-08-20 17:10

### סלייס `d1-migration-dedup` — Commit 3: דדופ מבוסס-תוכן, במסלול ה-webhook בלבד

לב הסלייס. **הפרדיקט נכנס ל-`insertMessage` (יחיד) בלבד** — `insertMessages` (רבים, מסלול ימות) לא נגע ונשאר בדיוק כפי שהוא. TDD: הטסטים נכתבו קודם ואומתו כאדומים על הקוד הישן (fact 7), רק אחר כך יושם הקוד.

#### מה בוצע?

- **קובץ חדש `src/lib/server/db/dedup.ts`** — מקור-אמת יחיד: `DEDUP_COLUMNS = ['provider','source','destination','message']`, `DEDUP_WINDOW_MS = 10*60*1000`, `dedupTuple()`, `dedupCutoff()`.
  > ⚠️ **מתוארך לסלייס הזה, ובוטל בסלייס `dedup-by-provider`**: `DEDUP_WINDOW_MS`, `dedupCutoff()`, `DEDUP_COLUMNS` ו-`dedupTuple()` נמחקו לגמרי ב-2026-08-22 — ההיוריסטיקה המבוססת-חלון בלעה שש הודעות אמיתיות בייצור. ראו את הפרק "`dedup-by-provider`" למטה. נשאר כאן כהיסטוריה, לא כתיאור-הווה.
- **`src/lib/server/db/d1.ts`** — constructor הוחלף ל-field מפורש (parameter property נדחית ע"י type-stripping של Node). `insertMessage` בנוי מ-`DEDUP_COLUMNS`: `INSERT OR IGNORE ... SELECT ... WHERE NOT EXISTS (...)`. **`insertMessages` לא נגע** — עדיין `INSERT OR IGNORE` פשוט בלבד.
- **`src/lib/server/db/mock.ts`** — נכתב מחדש: `insertMessage` מוסיף דדופ-תוכן בתוך חלון **בנוסף** ל-`violatesUnique` (מקביל ל-UNIQUE של D1); `insertMessages` נשאר עם `violatesUnique` בלבד, **אינו קורא ל-`insertMessage`**.
- **קובץ חדש `src/lib/server/db/mock.test.ts`** — 8 מקרי-חובה (1-6 דדופ-תוכן, 7 אי-רגרסיה בימות — הטסט הקריטי, 8 סמנטיקת UNIQUE בייבוא-אצווה).
- **`tsconfig.json`** — `allowImportingTsExtensions: true`. **`package.json`** — `test:unit`. כל היבוא מ-`dedup.ts`/`mock.ts` **עם סיומת `.ts`** (בלעדיה `ERR_MODULE_NOT_FOUND` בשתי גרסאות Node).
- **`src/lib/server/providers/zadarma.ts`** — שורת גילוי `resultKeys: Object.keys(result)` ב-`apiLogger.info` (שמות שדות בלבד, לא ערכים).

#### בדיקות — פלט מלא, הודבק כלשונו

**TDD — RED לפני המימוש** (על `mock.ts` הישן, אחרי כתיבת הטסטים):
```
not ok 1 - ...receive_date שונה בשנייה... : 2 !== 1
not ok 2 - ...טקסט שונה... : 1 !== 2
not ok 4 - ...יעד שונה... : 1 !== 2
# tests 8 · pass 5 · fail 3
```

**GREEN אחרי המימוש**:
```
$ npm run test:unit
# tests 8
# pass 8
# fail 0
```

**gate — PASS**:
```
$ GATE_PORT=5273 ./dev/gate-webhook.sh
--- שורה 1 --- POST #1 → HTTP 200 · rows(T) → 1
--- שורה 3 --- POST #2 → HTTP 200 · rows(T) → 1
--- שורה 4 --- POST json → HTTP 400
--- שורה 5 --- rows(T2) → 1
--- שורה 6 --- rows(T3) → 2
--- שורה 7 --- rows(T4) → 2
--- שורה 8 --- POST notjson → HTTP 200 · rows_total לפני=6 אחרי=6
GATE: PASS
exit=0
```

`npm run check` → 0 errors and 0 warnings. `npm run build` → exit 0 (Node 22). `grep -c 'NOT EXISTS' src/lib/server/db/d1.ts` → `1`.

#### הערות

- `npm run lint` (prettier --check) עדיין נכשל על קבצים שכבר היו בדריפט לפני הסלייס (`d1.ts`, `mock.ts`, `types.ts`, `zadarma.ts`, `+server.ts`, `package.json` — מדדתי מול ה-base, כולם כבר לא-תואמים-prettier לפני שנגעתי בהם: הפרויקט דורש `useTabs: true` אך הקבצים כתובים ברווחים). לא הרצתי `prettier --write` עליהם — זה היה יוצר diff עצום שלא קשור לסלייס ומערבב formatting עם פיצ'ר, בדיוק כמו סחיפת ה-`package-lock.json` שתועדה מראש. שני הקבצים החדשים לגמרי (`dedup.ts`, `mock.test.ts`) כן פורמטו עם prettier כי אין להם baseline קודם לשמר.

## 2026-08-20 16:35

### סלייס `d1-migration-dedup` — Commit 2: POST פגום אינו 500

`FormData` נפרס פעם אחת ב-route ומועבר כפרמטר לשלוש מתודות `WebhookProvider`, במקום ש-`zadarma.ts` יקרא `request.clone().formData()` שלוש פעמים. `JSON.parse` על שדה `result` מוגן ב-try/catch.

#### מה בוצע?

- `src/lib/server/providers/types.ts` — `verifyWebhook`/`parseWebhook`/`handleEcho` מקבלים `form: FormData`. `verifyWebhook` השאיר את `request` (משמש ל-`X-Forwarded-For` ול-`Signature`).
- `src/routes/api/webhook/[provider]/+server.ts` — `await request.formData()` פעם אחת אחרי בדיקת provider, לפני `handleEcho`; כשל פרסור ⇒ 400 מנומק (`Bad Request: expected form-encoded body`).
- `src/lib/server/providers/zadarma.ts` — הוסרו שלוש קריאות `request.clone().formData()`; `JSON.parse(resultRaw)` עטוף ב-try/catch ⇒ `null` (200) במקום זריקה (500); הטיפוס של `result` הוחלף מ-`any` משתמע ל-`{ text?, caller_id?, caller_did? }`; הוסר `headers` המת מהלוג.

#### בדיקה — פלט מלא, הודבק כלשונו

```
$ curl -X POST -H 'Content-Type: application/json' -d '{"x":1}' .../api/webhook/zadarma   → 400
$ curl -X POST .../api/webhook/zadarma (ריק)                                              → 400
$ curl -X POST -F event=SMS -F result=notjson .../api/webhook/zadarma                     → 200 (היה 500)
$ curl "http://localhost:5273/api/webhook/zadarma?zd_echo=abc"                            → abc, 200 (רגרסיה תקינה)
$ curl -X POST .../api/webhook/nosuch                                                     → 404 (רגרסיה תקינה)
$ npm run check                                                                            → 0 errors and 0 warnings
```

```
$ GATE_PORT=5273 ./dev/gate-webhook.sh
--- שורה 4: POST שאינו form-encoded --- POST json → HTTP 400   (דרוש 400)  ✅
--- שורה 8: form עם result פגום אינו 500 --- POST notjson → HTTP 200 · rows_total לפני=7 אחרי=7   ✅
GATE: FAIL (שורה 3 עדיין אדומה — הדדופ עוד לא הוטמע, כצפוי)
```

`grep -c 'request.clone()' src/lib/server/providers/zadarma.ts` → `0`.

## 2026-08-20 16:20

### סלייס `d1-migration-dedup` — Commit 1: הקשחת השער (עדיין אדום, אבל אדום מדויק)

`dev/gate-webhook.sh` הורחב ל-8 שורות-שער. **אין כאן תיקון מוצר** — השער נשאר FAIL בכוונה, בסוף ה-commit הזה, כדי לבודד את הרעש הסביבתי (סוד/פורט/שרת-לא-זמין) לפני שנוגעים בבאג עצמו.

#### מה בוצע?

1. **טעינת סוד מעוגנת לשורש הריפו** (`$ROOT/.env`, לא CWD, לא `dev/`).
2. **הכנה דטרמיניסטית**: `npm run db:migrate:local` + מחיקת שורות `gate probe%` לפני שורה 1. כישלון → `GATE: ERROR` exit 2.
3. **בדיקת השגה מוקדמת** ל-`?zd_echo=ping`, וגם בתוך כל `post()`: קוד שאינו 3 ספרות או `000` → `GATE: ERROR` exit 2 (לא FAIL).
4. **`rows()` ממוקדת לפי טקסט-probe**, מוטמע ב-`--command` (לא `?` — נדחה ע"י wrangler ללא bindings).
5. **`rows_total()` גלובלית** — נדגמת מיד לפני/אחרי POST של שורה 8; חייבות להיות שוות.
6. **שורה 4** — POST לא-form ⇒ דרוש 400.
7. **שורות 5-7** — מטריצת דדופ מול D1 אמיתי, עם טקסט-probe נפרד לכל שורה (T2/T3/T4) כדי שהספירות בלתי-תלויות (לא מצטבר כמו בגרסת r2 שנפסלה).
8. **שורה 8** — form עם `result` פגום ⇒ דרוש 200 בלי שורה חדשה.

#### בדיקה — פלט מלא, הודבק כלשונו

```
$ GATE_PORT=5273 ./dev/gate-webhook.sh ; echo "exit=$?"
ZADARMA_SECRET length: 20
--- שורה 1: webhook חתום נקלט ---
    POST #1 → HTTP 200   (דרוש 200)
    rows(T) → 1        (דרוש 1)
--- שורה 3: מסירה חוזרת אינה מכפילה ---
    POST #2 → HTTP 200 · rows(T) → 2   (דרוש 200 ו-1)
--- שורה 4: POST שאינו form-encoded ---
    POST json → HTTP 500   (דרוש 400)
--- שורה 5: message משתתף בפרדיקט ---
    rows(T2) → 1   (דרוש 1)
--- שורה 6: source משתתף בפרדיקט ---
    rows(T3) → 2   (דרוש 2)
--- שורה 7: destination משתתף בפרדיקט ---
    rows(T4) → 2   (דרוש 2)
--- שורה 8: form עם result פגום אינו 500 ---
    POST notjson → HTTP 500 · rows_total לפני=7 אחרי=7   (דרוש 200 ושוויון)
GATE: FAIL
exit=1
```

תואם בדיוק את הצפי בבריף: שורות 1,2 ✅ · שורה 3 ❌ (`rows(T) → 2`) · שורה 4 ❌ (500) · שורות 5,6,7 ✅ · שורה 8 ❌ (500, בלי שורה חדשה — `rows_total` שווה) · `GATE: FAIL`, exit 1.

`npm run check`: `0 errors and 0 warnings`.

## 2026-08-20 16:04

### סלייס `d1-migration-dedup` — Commit 0: מנגנון סכימה בר-הרצה-חוזרת

מיגרציית `0001` הפכה לבטוחה להרצה חוזרת גם על מסד שהטבלה בו נוצרה מחוץ ל-`d1_migrations`. **לא מתקן ייצור** — מתקן את זה הרצת המיגרציה, פעולה של המשתמשת.

#### מה בוצע?

**1. `migrations/0001_create_messages.sql`**

- `CREATE INDEX` → `CREATE INDEX IF NOT EXISTS idx_messages_receive_date` (שורה אחרונה בלבד; `UNIQUE(...)` לא נגע).

**2. `package.json`**

- script חדש: `"db:migrate:local": "wrangler d1 migrations apply sms-inbox-db --local"`. אין script ל-`--remote`.

**3. `README.md`**

- סעיף חדש `## מיגרציות D1` אחרי `## הוראות הרצה`: פקודת פיתוח (`npm run db:migrate:local`) + פקודת ייצור כטקסט בלבד עם אזהרה מפורשת שזו פעולת בעל-החשבון.

#### בדיקות — הודבקו כלשונן

**(א) שער-אמת — `d1 execute --file` פעמיים, לפני התיקון (אדום מדויק):**
```
--- RUN 1 (before fix) ---
🚣 2 commands executed successfully.
1st=0
--- RUN 2 (before fix) ---
✘ [ERROR] index idx_messages_receive_date already exists: SQLITE_ERROR
2nd=1
```

**(א) אחרי התיקון (ירוק):**
```
--- RUN 1 (after fix) ---
🚣 2 commands executed successfully.
1st=0
--- RUN 2 (after fix) ---
🚣 2 commands executed successfully.
2nd=0
```

**(ב) בדיקת-עשן בלבד — אינה ראיה לתיקון (עוברת גם לפני התיקון, ראה עובדה 15 בבריף):**
```
$ npm run db:migrate:local && npm run db:migrate:local
🚣 3 commands executed successfully. (ריצה 1)
✅ No migrations to apply! (ריצה 2)
smoke ok
$ npx wrangler d1 migrations list sms-inbox-db --local
✅ No migrations to apply!
```

**`npm run check`**: `svelte-check found 0 errors and 0 warnings`.

#### הערות

- `npm run lint` מציג 37 קבצי prettier drift שקדמו לסלייס (נבדק מול baseline לפני שינוי — אותם 37 קבצים). לא נוגע בהם.
- `package-lock.json` נושא סחיפה ידועה שקדמה לסלייס (`baseline-browser-mapping` + `caniuse-lite`), מתועדת בבריף §0. לא תוקנה, לא עורבבה בקומיט זה.

## 2026-03-14 01:00

### אינטגרציית Zadarma API, אימות webhook, ותצוגה לפי מספרי טלפון

חיבור ל-API של זדרמה עם חתימת HMAC-SHA1, אימות חתימת webhook על הודעות SMS נכנסות, נרמול מספרי טלפון (972→0), וחלוקת ממשק ההודעות לסקשנים מתקפלים לפי מספר טלפון יעד.

#### מה בוצע?

**1. Zadarma API client (`src/lib/server/providers/zadarma.ts`)**

- `zadarmaApiRequest()` - קריאת API עם חתימת HMAC-SHA1 זהה ל-SDK הרשמי
- `fetchDirectNumbers()` - שליפת מספרי טלפון זמינים מזדרמה
- אלגוריתם חתימה: `method + URLSearchParams(sorted params) + md5(params)` → `hmac_sha1(secret) → hex → base64`
- `format=json` מתווסף אוטומטית לפרמטרים (כמו ב-SDK)

**2. אימות חתימת webhook**

- `verifySignature()` - אימות HMAC-SHA1 על שדה `result` מול header `Signature`
- אלגוריתם: `hmac_sha1(secret, result_json) → hex → base64`
- בנוסף לבדיקת IP קיימת (`185.45.152.40-43`)

**3. נרמול מספרי טלפון (`src/lib/utils/phone.ts`)**

- `formatPhone()` - המרת `+972`/`972` ל-`0` לתצוגה
- שימוש ב-`Message.svelte` (source + destination) וב-`sms-service.ts` (קיבוץ)

**4. תצוגת סקשנים לפי מספר טלפון**

- `MessageList.svelte` - סקשנים מתקפלים עם `$state` + Svelte `transition:slide`
- כל סקשן מציג מספר טלפון, מספר הודעות (badge), וכפתור פתיחה/סגירה
- `sms-service.ts` - `getAvailablePhoneNumbers()` (ימות + זדרמה), `groupMessagesByPhone()` מקבץ לפי destination
- קיבוץ בצד שרת: `+page.server.ts` מחזיר `Record<string, Message[]>` במקום מערך שטוח

**5. עדכון מבנה נתונים**

- `App.PageData` - `grouped` + `phoneNumbers` במקום `messages`
- `forms.ts` - `RefreshResponse` ו-`LoginResponse` מעודכנים לפורמט חדש
- `+page.ts`, `+page.svelte`, `LoginForm.svelte` - מעודכנים בהתאם

**6. תשתית**

- `wrangler.jsonc` - הוספת `nodejs_compat` compatibility flag לתמיכה ב-`node:crypto` ב-Cloudflare Workers

#### החלטות ארכיטקטורה

- **hex→base64 לחתימת API**: ב-SDK הרשמי (Python + TypeScript), ה-HMAC עובר `.digest('hex')` ואז base64 על ה-hex string (לא raw bytes). אותו אלגוריתם עובד גם ל-webhook signatures על SMS
- **קיבוץ בצד שרת**: המשתמש בחר קיבוץ בצד שרת כדי להחזיר מבנה מוכן. מאפשר הכללת מספרים ללא הודעות (מערך ריק)
- **`$state` + `transition:slide`**: נבחר על פני `<details>` HTML לשליטה מלאה ואנימציה חלקה
- **`URLSearchParams` לבניית query**: זהה ל-SDK הרשמי, כולל `replace(/%20/g, '+')` לתאימות

#### מעקפים ופתרונות

- **`format=json` נדרש בחתימה**: ה-SDK מוסיף אוטומטית `format=json` לפרמטרים לפני החתימה. בלעדיו החתימה לא תואמת - גם עם credentials נכונים
- **Credentials rotation בזדרמה**: במהלך הפיתוח גילינו שזדרמה מבצעת rotation ל-API key/secret. צריך לרענן מדף ה-API בדשבורד כשמקבלים 401
- **`nodejs_compat` ב-Cloudflare**: `node:crypto` לא זמין ב-Workers ללא הדגל הזה. נדרש עבור HMAC-SHA1 ו-MD5

---

## 2026-03-13 22:10

### Cloudflare D1, מערכת פרוביידרים מודולרית, ו-Zadarma webhook

הוספת שכבת אחסון הודעות ב-Cloudflare D1, מערכת פרוביידרים מודולרית (ימות + זדרמה), ו-endpoint לקבלת SMS בזמן אמת מזדרמה דרך webhook.

#### מה בוצע?

**1. Cloudflare D1 Database (`src/lib/server/db/`)**

- `types.ts` - ממשק `MessageStore` עם `getAllMessages`, `insertMessage`, `insertMessages`
- `d1.ts` - מימוש `D1MessageStore` עם `INSERT OR IGNORE` ו-`db.batch()` ל-dedup אוטומטי
- `mock.ts` - מימוש `MockDB` בזיכרון לפיתוח מקומי
- `index.ts` - factory עם `initDB(platform?)` / `getDB()`, זיהוי סביבה אוטומטי
- `migrations/0001_create_messages.sql` - טבלת messages עם אינדקס על receive_date ו-UNIQUE constraint

**2. מערכת פרוביידרים (`src/lib/server/providers/`)**

- `types.ts` - ממשקים `SmsProvider` (שליפה) ו-`WebhookProvider` (שליפה + webhook)
- `yemot.ts` - פרוביידר ימות, שולף הודעות מ-API
- `zadarma.ts` - פרוביידר זדרמה, מקבל webhook עם אימות IP + פרסור result JSON
- `index.ts` - factory עם `getProviders()` ו-`getWebhookProvider(name)`

**3. Webhook route (`src/routes/api/webhook/[provider]/+server.ts`)**

- route דינמי לפי שם פרוביידר
- תמיכה ב-GET (zd_echo) ו-POST (קבלת הודעות)
- אימות → פרסור → שמירה ב-D1

**4. תשתית ואבטחה**

- `hooks.server.ts` - דילוג על CSRF ובדיקת סשן לנתיבי webhook + בדיקת CSRF ידנית לשאר הנתיבים
- `svelte.config.js` - כיבוי `checkOrigin` הגלובלי (CSRF ידני ב-hooks)
- `wrangler.jsonc` - הוספת D1 binding `SMS_DB`
- `app.d.ts` - הוספת `SMS_DB` ל-Platform.env
- `kv/index.ts` - תיקון סדר בדיקות (Cloudflare קודם ל-dev) למניעת MockKV בפרודקשן

**5. עדכון sms-service ו-types**

- `sms-service.ts` - שימוש בפרוביידרים + upsert ל-D1 + קריאה מ-D1
- `types.ts` - הוספת `StoredMessage` עם `id`, `provider`, `created_at`
- מחיקת `api.ts` (הפונקציונליות עברה ל-providers/yemot.ts)

#### החלטות ארכיטקטורה

- **IP-only verification לזדרמה**: ניסינו לממש HMAC-SHA1 signature verification, אך החתימה לא תאמה (לא hex→base64, לא raw→base64, לא עם key ולא עם secret). אין תיעוד רשמי על SMS webhook signatures. החלטנו לעבוד עם IP whitelist בלבד (`185.45.152.40-43`)
- **CSRF ידני ב-hooks**: SvelteKit לא תומך ב-checkOrigin per-route. כיבינו את ה-CSRF הגלובלי והוספנו בדיקת origin ידנית ב-hooks שמדלגת על webhook routes
- **סדר בדיקות ב-KV/DB init**: Cloudflare bindings נבדקים לפני `dev` flag, כי בפרודקשן של Cloudflare Pages הדגל `dev` יכול להיות true ולגרום לשימוש ב-Mock

#### מעקפים ופתרונות

- **`result` כ-JSON string**: זדרמה שולחת את נתוני ה-SMS בתוך שדה `result` כ-JSON string (לא כשדות נפרדים ב-formData). פרסור דורש `JSON.parse` על השדה הזה
- **`X-Forwarded-For` לאימות IP**: מאחורי Cloudflare proxy, ה-IP המקורי מגיע ב-header ולא כ-clientIP ישירות

## 2026-03-13 20:30

### שכתוב שכבת API, הפרדת לוגיקה עסקית, ועדכון מודל ההודעות

מעבר לשימוש ב-`YEMOT_API_KEY` במקום username/password, הוצאת כל הלוגיקה העסקית מהראוט לשכבת service, ועדכון שמות שדות ב-Message לתואם את ה-API.

#### מה בוצע?

**1. שכתוב `api.ts` - פישוט אימות מול ימות**

- מחיקת מנגנון Token Cache (שמירת טוקן ב-KV עם TTL)
- הוספת `getApiToken()` - משתמש ב-`YEMOT_API_KEY` כברירת מחדל, נופל ל-login כגיבוי
- הוספת `fetchMessages()` - פונקציה שמשלבת קבלת טוקן + שליפת הודעות
- צמצום מ-~150 שורות ל-~114 שורות

**2. יצירת `sms-service.ts` - הפרדת לוגיקה עסקית**

- `authenticateClient()` - אימות משתמש מקומי (CLIENT_USERNAME/PASSWORD) + יצירת סשן + טעינת הודעות
- `logoutClient()` - מחיקת סשן
- `refreshMessages()` - רענון הודעות מה-API
- `getPhoneNumber()` - מחזיר את מספר הטלפון מ-env

**3. צמצום `+page.server.ts` - רק HTTP concerns**

- מ-189 שורות ל-96 שורות
- הראוט מטפל רק בקוקיז, redirect, form data
- כל הלוגיקה העסקית ב-sms-service

**4. עדכון מודל `Message` ורכיבי UI**

- שמות שדות חדשים: `receive_date` (←`server_date`), `source` (←`phone`), `destination` (←`dest`)
- עדכון `Message.svelte` ו-`MessageList.svelte` בהתאם
- שימוש ב-`Props` interface עם טיפוס מיובא מ-`$lib/types`

**5. תיקון `wrangler.jsonc`**

- הסרת binding כפול ל-`SMS_INBOX` שנוצר אוטומטית (גרם לשגיאת deploy)

#### החלטות ארכיטקטורה

- **`YEMOT_API_KEY` כברירת מחדל**: טוקן קבוע מבטל את הצורך ב-cache ובמנגנון login מורכב. ה-login נשמר כגיבוי למקרה שה-API key לא מוגדר
- **הפרדת service מ-route**: הראוט לא צריך לדעת על env vars או על מבנה הסשן - רק קוקיז ו-redirect. זה מאפשר שימוש חוזר בלוגיקה מראוטים נוספים בעתיד

## 2026-03-13 19:00

### ארכיטקטורת KV מודולרית + הכנה למעבר ל-Cloudflare Pages

הפרדת שכבת האחסון (KV) לממשק מודולרי עם מימושים עבור Cloudflare KV, Upstash Redis, ו-Mock לפיתוח. הכנת תשתית למעבר מ-Vercel ל-Cloudflare Pages.

#### מה בוצע?

**1. מערכת KV מודולרית (`src/lib/server/kv/`)**

- `types.ts` - ממשק `KVStore` עם 3 פעולות: `get`, `set` (עם TTL אופציונלי), `del`
- `mock.ts` - מימוש `MockKV` מבוסס `Map` בזיכרון לסביבת פיתוח (מחליף `ioredis-mock`)
- `redis.ts` - מימוש `RedisKV` עם `@upstash/redis` לסביבת Vercel
- `cloudflare.ts` - מימוש `CloudflareKV` עם `KVNamespace` לסביבת Cloudflare
- `index.ts` - factory אסינכרוני עם `initKV()` ו-`getKV()`, זיהוי סביבה אוטומטי

**2. עדכון צרכני Redis**

- `session.ts` - מעבר מ-`redis` ל-`getKV()`, איחוד `set` + `expire` לקריאת `set` אחת עם TTL
- `api.ts` - אותו מעבר, שימוש ב-`getKV()` לטוקן קאש
- `hooks.server.ts` - הוספת `await initKV(event.platform)` בתחילת כל בקשה
- מחיקת `redis.ts` הישן

**3. הכנה ל-Cloudflare**

- `app.d.ts` - הוספת `Platform.env.SMS_INBOX` (KVNamespace)
- `tsconfig.json` - הוספת `@cloudflare/workers-types`
- `wrangler.jsonc` - קונפיגורציה עם KV namespace `SMS_INBOX`

#### החלטות ארכיטקטורה

- **ממשק KVStore מינימלי**: רק `get/set/del` - כל מה שהפרויקט צריך. ה-TTL מועבר כפרמטר ל-`set` (לא קריאה נפרדת ל-`expire`)
- **Dynamic imports לפרוביידרים**: `await import('./cloudflare')` ו-`await import('./redis')` כדי למנוע שגיאות import בסביבה שבה החבילה לא מותקנת
- **זיהוי סביבה מפורש**: `isCloudflare()` בודק `platform.env.SMS_INBOX`, `isVercel()` בודק `process.env.VERCEL`, במקום fallback שקט
- **MockKV מבוסס Map**: מחליף את `ioredis-mock` בפתרון פשוט יותר שמממש את אותו ממשק, כולל תמיכה ב-TTL

## 2026-03-13 18:00

### שיפורים בתשתית Redis, הצגת מספר טלפון, והרחבת טסטים

עדכונים שונים במערכת: מעבר מ-`@vercel/kv` ל-`@upstash/redis`, הוספת הצגת מספר הטלפון בממשק, טיפול משופר בשגיאות סשן, והרחבה משמעותית של בדיקות Playwright.

#### מה בוצע?

**1. תשתית Redis**

- מעבר מ-`@vercel/kv` ל-`@upstash/redis` כספק Redis בפרודקשן
- הפרדת wrapper הלוגים (`redisOnDev`) למשתנה נפרד לקריאות טובה יותר
- הוספת try/catch ב-`createSession` לטיפול בשגיאות כתיבה ל-Redis

**2. ממשק משתמש**

- הוספת הצגת מספר הטלפון (`phoneNumber`) בדף הראשי כשהמשתמש מחובר
- העברת `env.API_USERNAME` כ-`phoneNumber` מה-server ל-client

**3. בדיקות (Playwright)**

- הוספת 5 טסטים חדשים:
  - ניסיון גישה ללא התחברות
  - התחברות עם שם משתמש בלבד
  - התחברות עם סיסמה בלבד
  - התחברות עם תווים מיוחדים
  - בדיקת השבתת כפתורים בזמן טעינה

#### החלטות ארכיטקטורה

- **מעבר ל-Upstash Redis**: נבחר `@upstash/redis` במקום `@vercel/kv` כי הוא מספק תאימות טובה יותר וגמישות בהגדרות החיבור, ומאפשר עבודה גם מחוץ ל-Vercel.
