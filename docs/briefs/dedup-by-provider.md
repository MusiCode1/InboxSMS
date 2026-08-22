# ‏סלייס `dedup-by-provider` — ‏בריף

> **‏תאריך**: 2026-08-22 · **‏גרסה**: r4 — ‏אחרי סבב אביגיל ‏שלישי
> **‏סוג מסמך**: ‏בריף ביצועי לסלייס — ‏לא תוכנית טרום-בריף
> **‏אימות אביגיל**: r1 🟡 (12, 3 🔴) · r2 🟡 (9, 1 🔴) · **r3 🟡 (8, ‏אפס 🔴)** → ‏**‏כולם הוטמעו**.
> ‏דוחות: `.../reports/InboxSMS/dedup-by-provider-avigail{,-r2,-r3}.md`
> **Dispatch**: ‏מותר לאליעזר רק אחרי `READY`.
> **Complexity**: 4/10 (verifier: light — `calev`)
> **‏תלויות (`depends_on`)**: `[]`
> **Base**: **‏קצה** ‏הענף `integration/run-dedup-by-provider` — ‏השתמש בשם הענף, ‏לא ב-hash
> (‏שני השערים ‏ו-`dev/probe-bump.mjs` ‏מקומטים בו; ‏ה-hash ‏זז בכל תיקון-בריף.
> ‏בזמן הכתיבה של r3: `89a7afb` + ‏קומיט התיקונים שאחריו).
> **‏פקודת-המשימה**: `plans/missions/dedup-by-provider.md` — ‏קרא אותה, ‏היא הגבולות.
> **‏דוחות**: `/home/user/Projects/brief-driven-slices/main/reports/InboxSMS/`

---

## ‏מה השתנה ב-r2 (‏למי שקרא את r1)

> ‏שלושת ה-🔴 ‏כולם ב-§5 — ‏טענות על **‏כוח-האבחנה של השער**, ‏לא על הארכיטקטורה.
> ‏אביגיל אישרה במפורש: ‏שלושת האנקרים, ‏חמש חתימות ה-API, ‏ההנמקה על האילוץ,
> ‏סדר הקומיטים ‏ותלות-הסדר — ‏כולם עמדו בבדיקה. **‏הממצא החשוב ביותר הוא 4** —
> ‏חור-כיסוי, ‏לא טעות.

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🔴 1 — **DoD 11 ‏אדום מובנה**: `grep 'zadarma'` ‏ב-`db/` ‏מחזיר 11 ‏התאמות ב-`mock.test.ts`, ‏שהבריף עצמו **‏משמר ‏ומוסיף** ‏להן | ‏ה-grep ‏צומצם לקוד-מוצר: `--include='*.ts' --exclude='*.test.ts'`. ‏נמדד אחרי התיקון: **‏פלט ריק** ‏על ה-base |
| 🔴 2 — **M2 ‏מפילה גם את סעיף 3**: ‏הפרוב תמיד-פעיל רושם `RETRYPROBE_500` ‏ל-`$LOG` ‏בתוך חלון-הספירה, ‏ו-`RETRYPROBE_500` ‏נמצא ב-`PROBES` | ‏השער **‏צודק** ‏(‏סמן-מדידה ‏שמופיע כברירת מחדל ‏הוא בדיוק מה שסעיף 3 ‏אוסר) — **‏הטענה בבריף הייתה שגויה**. M2 ‏מפילה **‏שתי** ‏שורות, ‏וכתוב למה |
| 🔴 3 — **M4 ‏מפילה 2 ‏מתוך 3**: `ZADARMA_PROBE_PAYLOAD` ‏יושב ב-`zadarma.ts` ‏ולא ב-route | M4 ‏הוגדרה מחדש ‏כמחיקת **‏כל** ‏קוד המדידה ‏(‏route + ‏שני הפרובים) ⇒ ‏כל ארבע שורות סעיף 5. ‏נוספה **M4ב** ‏למחיקה חלקית |
| 🟡 4 — 🔴-**‏בפועל**: ‏החיווט של `insertWithBump` ‏ב-`d1.ts` ‏**‏לא מכוסה ע"י כלום**. ‏סעיף 1 ‏שולח עם `sleep 1` ⇒ ‏אין התנגשות; ‏הטסטים מכסים את הפונקציה הטהורה ‏ואת MockDB. ‏מימוש שמוותר על ה-bump ‏ב-D1 ‏עובר הכול | **‏סעיף 6 ‏חדש בשער**: `dev/probe-bump.mjs` — ‏מריץ `D1MessageStore` ‏מול D1 ‏אמיתי (miniflare, ‏בזיכרון) ‏עם חותמת **‏קבועה**, ‏ולכן ההתנגשות דטרמיניסטית. ‏נמדד על ה-base: `rows=1 dates=000` — ‏ההודעה השנייה נבלעת. ‏אחרי: `rows=3 dates=000,001,002` |
| 🟡 5 — ‏מחיקת `ZADARMA_PROBE_SIG` ‏לבדו עוברת את כל השער ‏ואת DoD 9 | ‏שורה **‏נפרדת** ‏בסעיף 5 ‏ל-SIG, ‏ו-DoD 9 ‏פוצל ל**‏ארבעה** greps ‏נפרדים |
| 🟡 6 — §9 ‏ש"פ 1 ‏מבטיח תיעוד ב-`docs/decisions/` ‏שאף קומיט אינו מייצר | ‏ההבטחה תוקנה: **‏מרדכי** ‏כותב את ה-decision, ‏לא אליעזר. ‏זה אינו קומיט של הסלייс |
| 🟡 7 — "‏מיפוי 1:1"‏ ‏אינו נובע מעובדה 11: ‏זדרמה **‏רשומה** ‏ב-`getProviders()` ‏ולכן חיה על מסלול המשיכה | ‏הטענה עוגנה מחדש ב-`zadarma.ts:61-64` (`fetchMessages(): return []`) ‏ונוסחה כ"‏עקר היום"‏, ‏לא "‏לא קיים"‏. ‏נוספה הערה מחייבת ב-`dedup.ts` |
| 🟢 8 | ‏הפלט של עובדה 11 ‏הוחלף בפקודה שבאמת הפיקה אותו |
| 🟢 9 | ‏הטענה "‏יבוא מ-`../logger` ‏שובר את `node --test`"‏ ‏**‏נמשכת** — ‏היא שגויה, ‏אביגיל מדדה ש-pino ‏נטען. ‏רק ה-alias ‏של `$lib/*` ‏נשבר |
| 🟢 10 | ‏עובדה 3 ‏נוסחה ‏עם חותמת-זמן: 53 ‏שורות **‏בזמן המדידה** |
| 🟢 11 | §0.6: ‏הטענה על שורות 5-7 ‏של `gate-webhook` ‏תוקנה — ‏אחרי הסלייс הן בדיקות-צורה, ‏לא כוח-אבחנה |
| 🟢 12 | §4 Commit 2: ‏צוין במפורש ש-`d1.ts:3` (‏שורת ה-import) ‏משתנה גם היא |

---

## ‏מה השתנה ב-r3 (‏אחרי סבב אביגיל ‏שני — 9 ‏ממצאים, 🔴 ‏אחד)

> ‏אביגיל אימתה שכל 12 ‏הממצאים של r1 ‏נסגרו, ‏ששחזור הפלט המודבק ב-§0.6 ‏זהה **‏בית-בית**,
> ‏ושסעיף 6 ‏החדש דטרמיניסטי (‏שלוש הרצות רצופות ‏ושתי הרצות מקבילות — ‏פלט זהה),
> ‏נקי-תהליכים, ‏ותופס יותר מ-M6 ‏לבדה. ‏ה-🔴 ‏היחיד הוא **‏תפר שנוצר ב-r2 ‏עצמו**.

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🔴 1 — **‏היבוא `from '../logger'` ‏שהבריף הורה עליו ‏היה מפיל את סעיף 6 ‏לצמיתות.** `probe-bump.mjs` ‏טוען את `d1.ts` ‏ב-node **‏נקי**, ‏לא דרך Vite, ‏ושם אין extension-resolution ⇒ `ERR_MODULE_NOT_FOUND`. `bumpprobe()` ‏בולע את ה-stderr, ‏מחזיר `ERR`, ‏והשער נשאר FAIL **‏אחרי מימוש נכון לחלוטין**. `npm run check` ‏נשאר ירוק ⇒ ‏מלכודת בלתי-נראית | ‏ההוראה שונתה ל-**`from '../logger.ts'`**. ‏שתי המדידות הורצו על `d1.ts` ‏האמיתי (‏עובדות 15-16): ‏בלי סיומת → `ERR_MODULE_NOT_FOUND` ‏ו-`bumpprobe()`=`ERR`; ‏עם סיומת → ‏הסקריפט רץ ‏ו-`npm run check` ‏נשאר `0 errors, 0 warnings` |
| 🟡 2 — ‏ספירות "‏מה נשאר ירוק"‏ ב-M1 ‏וב-M2 ‏נשארו מעידן ה-11 ‏שורות | M1: 10→**12**. M2: 9→**10** |
| 🟡 3 — **M1 ‏דו-משמעית**: "‏החזר דדופ"‏ ‏בקריאה של ‏שחזור-המימוש-הקודם ‏מפילה גם את סעיף 6 (‏נמדד: ‏ה-base ‏הוא בדיוק המימוש ההוא, ‏ושם `rows=1`) ‏ודורשת לשחזר סמלים שנמחקו | ‏נוסח מפורש: **‏רק מחרוזת ה-SQL**, `insertWithBump` ‏נשאר במקומו, ‏וסעיף 6 ‏**‏חייב להישאר ירוק** |
| 🟢 4 | `miniflare` ‏אינו תלות מוצהרת (‏מורמת מ-`wrangler`). ‏מתועד כסיכון 15 ‏עם ‏הוראת-אבחון — ‏ולא הוצהר, ‏כדי לא להכניס עותק שני ‏שגרסתו עלולה להיפרד מזו של `wrangler` |
| 🟢 5 | "DoD 9 ‏פוצל לשלושה"‏ ‏בטבלת r2 ‏← **‏ארבעה** |
| 🟢 6 | ‏עובדה 12: ‏הפלט הוחלף בשש השורות שהפקודה באמת מדפיסה |
| 🟢 7 | **‏הרצת השער משמידה לצמיתות את שורות זדרמה ב-D1 ‏המקומי** (`DROP TABLE`, ‏וסעיף 4 ‏משחזר רק ימות). ‏ב-worktree ‏חדש זה לא-מזיק; ‏מהצ'קאאוט הראשי — ‏כן. ‏נוסף אזהרה ב-§0 ‏וסיכון 16 |
| 🟢 8 | **`WEBHOOK_INSERT_DROPPED` ‏לא אומת ע"י דבר** ⇒ ‏מימוש שמחזיר `null` ‏בשקט עבר. `probe-bump.mjs` ‏לוכד עכשיו את פלט הלוגר ‏ומדווח `dropped=yes/no`; ‏השער דורש `dropped=yes` |
| 🟢 9 | ‏ה-hash ‏בכותרת עודכן |

---

## ‏מה השתנה ב-r4 (‏אחרי סבב אביגיל ‏שלישי — 8 ‏ממצאים, **‏אפס 🔴**)

> ‏אביגיל **‏מימשה את קומיט 2 ‏בעותק ‏מחוץ לריפו ‏לפי ה-skeleton ‏מילה-במילה ‏והריצה**:
> `PROBE_BUMP: rows=3 dates=000,001,002 dropped=yes` · `0 errors and 0 warnings` ·
> `✓ built` · `# pass 67 # fail 1` — ‏והכישלון היחיד הוא בדיוק טסט 1 ‏שהבריף מתכנן להפוך.
> ‏כלומר **‏שורת-השער של סעיף 6 ‏בת-השגה, ‏והתכנון עובד בפועל ‏ולא רק על הנייר.**
> ‏גם התיקון של ה-🔴 ‏מ-r2 ‏נבדק ב-`npm run build` ‏תחת Node 22 ‏(‏שלא נבדק קודם):
> ‏עובר, ‏ואין כפילות pino ‏בבאנדל.

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🟡 1 — §4 Commit 3 ‏עדיין כתב `GATE: PASS, 11/11` ‏בעוד DoD 5 ‏דורש 13 | **13/13** |
| 🟡 2 — **M1 ‏בניסוח r3 ‏אינה ניתנת לביצוע כלשונה.** ‏ה-`insertMessage` ‏החדש קושר **5** ‏פרמטרים; ‏ה-SQL ‏שהמוטציה מבקשת דורש **10**. ‏החלפת מחרוזת בלבד ⇒ `Wrong number of parameter bindings` ⇒ `probe-bump` ‏קורס ⇒ ‏סעיף 6 = `ERR`, ‏בניגוד להבטחה המפורשת ‏שהוא נשאר ירוק. ‏תפר שנוצר ‏בתיקון של r2 | M1 ‏נכתבה כ**‏גוש קוד מלא** ‏להחלפה בתוך ה-callback — SQL ‏**‏ו-10 ‏ה-binds**. ‏ההסבר למה סעיף 6 ‏בכל זאת נשאר ירוק ‏נוסף במפורש: ‏הפרוב שולח **‏טקסטים שונים**, ‏ולכן הפרדיקט מרשה ‏וה-UNIQUE ‏חוסם ‏והקידום מתגבר |
| 🟢 3 | M6: "‏כל 14 ‏תנאי ה-DoD ‏חוץ מ-13"‏ ← **"‏חוץ מ-5 ‏ומ-13"‏** (‏סעיף 6 ‏הוא שורה בשער ⇒ `GATE: FAIL`) |
| 🟢 4 | `probe-bump.mjs` ‏לוכד עכשיו גם `console.warn` — `logger.ts` ‏ממפה רמה 40 ‏לשם, ‏ומימוש שרושם ב-`dbLogger.warn` ‏היה נותן `dropped=no` ‏כוזב |
| 🟢 5 | ‏צוינו גם `mock.ts:3` ‏ו-`isDebugOn` ‏ב-`zadarma.ts` ‏כשורות-יבוא שמשתנות |
| 🟢 6 | ‏עובדה 16 ‏נוסחה מחדש — ‏הניסוי הוסיף **‏גם קריאת-לוג זמנית**, ‏ולכן הסמן הופיע. ‏ה-base ‏עצמו: `dropped=no` |
| 🟢 7 | **‏הנימוק של סיכון 15 ‏היה תירוץ ‏והוחלף**: `probe-bump` ‏הוא תהליך נפרד ‏שאינו חולק אובייקט D1 ‏עם wrangler ⇒ ‏אין משטח שיכול להתפצל. ‏ההגנה האמיתית היא `package-lock.json` ‏המקומט |
| 🟢 8 | ‏הייחוס תוקן: ‏ל-§3 ‏של פקודת-המשימה **‏שלושה** ‏אילוצים; ‏שני האחרים מקורם ב-§2/§6.1 ‏ובסלייס קודם |

---

## §0 — Pre-flight

### ‏תלויות

‏אין. `depends_on: []`. ‏הסלייס בנוי ישירות על ענף-ההרצה, ‏שכולל את
`m2m-api-on-d1` (‏מוזג ב-`26bff02`) ‏ואת `d1-migration-dedup`.

### Worktree

```bash
cd /home/user/Projects/InboxSMS
git worktree add .worktrees/dedup-by-provider -b slice/dedup-by-provider integration/run-dedup-by-provider
cd .worktrees/dedup-by-provider

# 1. .env אינו ב-git ⇒ אינו קיים ב-worktree חדש. שני השערים לא יעבדו בלעדיו.
ln -s ../../.env .env

# 2. node_modules — חובה Node 22 (`.npmrc` מכיל engine-strict=true)
eval "$(fnm env --shell bash)"; fnm use 22
npm install                      # fallback מותר: ln -s ../../node_modules node_modules (תעד כסטייה)
```

> ⚠️ `.env` **‏מכיל אישורים אמיתיים של המשתמשת**. ‏אל תדפיס את תוכנו, ‏אל תעתיק ממנו
> ‏ערכים לקוד/‏לוגים/‏דוחות, **‏ואל תערוך אותו** — ‏הוא symlink ‏לקובץ האמיתי. ‏כל knob
> ‏שאתה צריך לשנות ‏מועבר **‏כמשתנה-סביבה בהשקה** (‏עובדה 6 ‏למטה: ‏נמדד end-to-end
> ‏ש-`process.env` ‏גובר על `.env` ‏ומגיע ל-`$env/dynamic/private`).
>
> ⚠️ **‏הרצת `gate-dedup.sh` ‏עושה `DROP TABLE messages` ‏ומשחזרת סכימה ריקה** (‏סעיף 2).
> ‏סעיף 4 ‏מחזיר את שורות **‏ימות** ‏דרך `/api/sync`, ‏אבל **‏שורות זדרמה אינן ניתנות
> ‏למשיכה חוזרת** (`fetchMessages(): []`) ⇒ ‏הן אבודות. ‏ב-worktree ‏חדש זה לא-מזיק
> (‏ה-D1 ‏שם ריק ממילא) — ‏אבל **‏אל תריץ את השער מהצ'קאאוט הראשי** ‏אם יש שם נתוני
> ‏זדרמה שחשובים לך (‏אביגיל r2, ‏ממצא 7).
>
> `.wrangler/state` ‏הוא **‏פר-worktree** ⇒ ‏ה-D1 ‏המקומי שלך ‏מתחיל **‏ריק**.
> `no such table: messages` ‏בהתחלה הוא ‏צפוי. ‏הקמה:
> `npx wrangler d1 execute sms-inbox-db --local --file=migrations/0001_create_messages.sql`
> **‏ולא** `migrations apply` — ‏ראה מלכודת 2 ‏למטה.

### ‏גרסת Node

‏ברירת המחדל במכונה: **Node 25.9.0**. `npm run build` (adapter-cloudflare) ‏נופל תחתיה.

```bash
eval "$(fnm env --shell bash)"; fnm use 22    # → v22.23.2
```

`npm run check` ‏ו-`node --test` ‏עובדים בשתי הגרסאות; `npm run build` ‏דורש 22.

### ‏איך להריץ

| ‏מה | ‏פקודה | ‏הערות |
|---|---|---|
| ‏שרת פיתוח | ‏ראה **‏מתכון ההרמה** ‏למטה | **‏מתוך ה-worktree**. ‏לא 5173 — ‏תפוס ‏ע"י המשתמשת |
| ‏שער הסלייס | `GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh` | ‏מרים ‏ומכבה ‏שרת-דיבאג ‏בעצמו ‏בסעיף 5 |
| ‏בדיקת-חיווט D1 | `node dev/probe-bump.mjs` | ‏רץ גם לבדו. ‏סעיף 6 ‏של השער קורא לו |
| ‏שער ‏אי-רגרסיה A | `GATE_PORT=5273 ./dev/gate-webhook.sh` | **‏שורה 3 ‏שלו הופכה** — ‏ראה §0.6 |
| ‏שער ‏אי-רגרסיה B | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | ‏חייב להישאר PASS (‏עובדה 9) |
| typecheck | `npm run check` | ‏בסיס נקי: **0 errors, 0 warnings** (‏עובדה 8) |
| ‏יוניט | `npm run test:unit` · ‏וגם `TZ=UTC npm run test:unit` | ‏בסיס: **68 pass, 0 fail** (‏עובדה 8) |
| build | `fnm use 22 && npm run build` | ‏בסיס: exit 0 (‏עובדה 8) |
| ‏שאילתת D1 | `npx wrangler d1 execute sms-inbox-db --local --command="…"` | **‏רק `--local`** |

### ‏פורטים ותהליכים — ‏גבול קשיח

| ‏פורט | ‏מי | ‏מה מותר |
|---|---|---|
| 4000 | ‏תהליך של סוכן אחר | **‏לא לגעת. ‏לא להרוג. ‏לא לתפוס.** |
| 4213 | ‏תהליך של סוכן אחר. **‏גם הערך של `$PORT` ‏בסביבה** | ‏לא לגעת |
| 5173 | `vite dev` ‏של המשתמשת | ‏לא להרוג. ‏אל תשתמש בו |
| **5273** | ‏שלך — ‏השרת הראשי | ‏השקה והריגה של ה-PID ‏שלך בלבד |
| **5275** | ‏שלך — **‏שרת-הדיבאג ש-`gate-dedup.sh` ‏מרים בעצמו** ‏בסעיף 5 | ‏אל תרים עליו כלום ידנית ‏בזמן שהשער רץ |
| 5274 / 5277+ | ‏גיבוי — ‏שלך | ‏אם אחד מהם תפוס |

#### 🔴 ‏הרמה וכיבוי של שרת — ‏המתכון הזה, ‏לא `$!`

`npx vite dev` ‏מריץ **‏שני** ‏תהליכים; `kill $!` ‏הורג את העטיפה ‏והילד ממשיך להחזיק
‏את הפורט. ‏זה ייצר שרת יתום בסלייס הקודם.

```bash
P=5273
ss -ltnH "sport = :$P" | grep -q . && echo "$P תפוס — עבור ל-5274/5277+. אל תהרוג תהליך זר."
eval "$(fnm env --shell bash)"; fnm use 22
: > /tmp/gate-dev.log                      # 🔴 חובה — ראה מלכודת 3
NODE_OPTIONS=--dns-result-order=ipv4first npx vite dev --port $P --strictPort >> /tmp/gate-dev.log 2>&1 &
for i in $(seq 1 40); do ss -ltnH "sport = :$P" | grep -q . && break; sleep 1; done
ss -ltnpH "sport = :$P" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u > /tmp/vite-$P.pids
cat /tmp/vite-$P.pids
until [ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "http://localhost:$P/")" = 200 ]; do sleep 1; done
echo "root=200"

# --- כיבוי ---
xargs -r kill < /tmp/vite-$P.pids; sleep 3
ss -ltnH "sport = :$P" | grep -q . && echo "עדיין תפוס" || echo "פורט $P שוחרר"
```

‏**‏מדידת מרדכי על המתכון הזה** (‏על ה-base): `pid 2679447` · `root=200` · ‏כיבוי → ‏שוחרר.
‏המתנה **‏פעילה**, ‏לא `sleep` ‏קבוע: ‏זמן העלייה נמדד בין 1.8 ‏ל-11.6 ‏שנ' ‏על המכונה הזאת.

> ⚠️ ‏אל תאמת "‏אפס יתומים"‏ ב-`pgrep -f 'vite dev --port 5273'` — ‏הוא מתאים את
> ‏שורת-הפקודה של ה-`pgrep` ‏עצמו ‏ומחזיר התאמה גם כשאין שרת. ‏אימות אמיתי:
> `ss -ltnH "sport = :$P"` ‏ריק.
>
> ❌ **`pkill` / `killall` ‏אסורים לחלוטין.**

### 🔴 ‏שלוש מלכודות שכבר נשרפו — ‏אל תיפול בהן שוב

1. **`GATE_PORT`, ‏לא `PORT`.** `$PORT` = `4213` ‏בסביבה ‏ושולח את השער לשרת זר.
2. **`wrangler d1 migrations apply` ‏מדלג אחרי `DROP TABLE`** — ‏פנקס המיגרציות אינו
   ‏מתאפס, ‏והוא מדפיס `✅ No migrations to apply!` ‏על DB ‏בלי טבלה. ‏להקמה/‏שחזור:
   `d1 execute --file=migrations/0001_create_messages.sql`. (`gate-dedup.sh` ‏עושה
   ‏בדיוק זאת בסעיף 2 — ‏ראה עובדה 5.)
3. **‏שורת-שער שהשוותה `ERR == ERR` ‏עברה.** `chk` ‏נכשל עכשיו על `ERR` ‏בכל צד.
   ‏אל תחזיר את זה. ‏באותה משפחה: `grep -c … || echo 0` — ‏ראה עובדה 4.

### ‏אילוצים בלתי-ניתנים למשא-ומתן

> ‏שלושת הראשונים הם **‏פקודת-המשימה §3** ‏כלשונם. 4 ‏נגזר מ-§2 (scope) ‏ומ-§6.1
> (‏תנאי-עצירה); 3 ‏הוא **‏לקח מסלייс קודם**, ‏לא מפקודת-המשימה (‏אביגיל r3 ‏ממצא 8).

1. 🔴 **‏אסור למחוק את קוד המדידה.** ‏הנחיית המשתמשת, ‏מפורשות. ‏לעטוף בדגלים
   ‏(`DEBUG_WEBHOOK_RAW`, `DEBUG_RETRY_PROBE`), ‏כבוי כברירת מחדל, ‏כך שההחזרה היא
   ‏שינוי משתנה סביבה — ‏לא שחזור קוד. **‏סעיף 5 ‏של השער תופס מחיקה.**
2. **‏אין `--remote`.** ‏אף פקודת `wrangler` ‏שנוגעת בייצור.
3. **‏אל תיגע ב-`src/lib/pure/zadarma-signature.ts`** — ‏הנתיב הנחתם כולל `/v1`.
4. **‏אל תשנה את `migrations/0001_create_messages.sql`** ‏ואל תוסיף מיגרציה. ‏ראה §9 ‏ש"פ 1.

### Reading list

**must-read** (‏לפני שמתחילים):
`plans/missions/dedup-by-provider.md` · `dev/gate-dedup.sh` (‏הוקשח ורץ — §0.6) ·
`src/lib/server/db/{dedup,d1,mock,types,index}.ts` · `src/lib/server/db/mock.test.ts` ·
`src/routes/api/webhook/[provider]/+server.ts` · `src/lib/server/providers/zadarma.ts` ·
`migrations/0001_create_messages.sql`

**reference** (‏בזמן עבודה):
`src/lib/pure/phone.ts` (‏הערת-הפתיחה — ‏חוזה "‏מודול טהור"‏) ·
`src/lib/pure/apiKey.test.ts` (‏סגנון הטסטים) · `src/lib/server/sms-service.ts` ·
`src/lib/server/logger.ts` · `docs/decisions/inboxsms.md` ‏ו-`docs/decisions/InboxSMS.md` (‏שני קבצים, ‏הבדל-רישיות — ‏ידוע)

### ‏מקורות חיצוניים

**‏אין תלות חדשה.** ‏שני הספקים כבר ממומשים, ‏ואופי ההתנהגות שלהם **‏נמדד** ‏ולא נלקח
‏מתיעוד — ‏פקודת-המשימה §8א. ‏מה שנמדד בייצור ‏ב-21-22/08 ‏ומחייב את העיצוב:

| ‏טענה | ‏המדידה |
|---|---|
| ‏זדרמה **‏אינה משכפלת** | ‏יומן ה-SMS ‏של הטלפון: 7 ‏שליחות של `Test 05`; ‏הלוג: 7 ‏מסירות. ‏זיווג 1:1 ‏עם השהיה קבועה של ~2.3s |
| ‏זדרמה **‏אינה מנסה שוב** | ‏שתי הודעות `RETRYPROBE`, **500 ‏בשתיהן**, 35 ‏דקות מעקב — ‏אפס מסירות חוזרות |
| ‏**‏אין מזהה** ‏בזדרמה | 86 ‏שדות הושוו בין 7 ‏מסירות. 11 ‏משתנים — ‏כולם תשתית Cloudflare (`cf-ray`, TLS nonce, `wallTime`). `content-length: 128` ‏זהה בכולן |
| ‏לימות **‏אין id, ‏אבל יש חותמת יציבה** | `GetIncomingSms` ‏מחזירה 4 ‏שדות: `source`, `destination`, `message`, `receive_date`. ‏החותמת **‏זהה בכל משיכה** |
| ‏הדדופ הנוכחי **‏מזיק** | 7 ‏מסירות → **‏שורה אחת** ‏ב-D1 |

⇒ **‏אין retry ‏ואין API ‏לשליפה חוזרת. ‏כל 500 ‏מה-webhook הוא הודעה שאבודה לתמיד.**
‏זה לא ליטוש — ‏זו מניעת אובדן נתונים, ‏והוא הנימוק לכל §4 Commit 3.

---

## §0.5 — ‏עובדות מעוגנות

> ‏כל שורה כאן ‏הורצה במכונה הזאת ב-2026-08-22 ‏על קצה ענף-ההרצה ‏ע"י מרדכי.
> ‏הפקודה והפלט מובאים כלשונם. **‏מה שאין כאן — ‏אינו עובדה, ‏גם אם הוא נשמע סביר.**

| # | ‏טענה | ‏הפקודה | ‏הפלט |
|---|---|---|---|
| 1 | 🔴 **‏הסכימה מכילה `UNIQUE(source, receive_date, provider)`** — ‏אילוץ ברמת-הטבלה, ‏קיים מ-`0001` | `cat migrations/0001_create_messages.sql` | `UNIQUE(source, receive_date, provider)` (‏שורה 9) |
| 2 | 🔴 **‏האילוץ הזה בולע שתי הודעות ‏*‏שונות*‏ ‏מאותו שולח באותה חותמת** | `INSERT OR IGNORE … VALUES ('A-…',…,'2099-01-01T00:00:00.000Z','yemot'),('B-…',…,‏אותה חותמת,'yemot')` ‏ואז `SELECT message …` | `שורות שנשמרו: ['A-uniqprobe-2680172']` — **`B` ‏נעלמה בשקט** |
| 3 | ‏בפועל, ‏ב-53 ‏שורות ימות אמיתיות (‏המניין **‏בזמן המדידה**; ‏הוא גדל עם כל הודעה אמיתית חדשה) — **‏אפס התנגשויות כאלה** | `SELECT source, receive_date, count(*) n, count(DISTINCT message) dm … GROUP BY source, receive_date HAVING n>1 OR dm>1` ‏(‏וגם ‏בגרעיניות ‏דקה) | `"results": []` ‏בשתי השאילתות. ‏טווח הנתונים: `2025-05-26 13:57:26` ‏עד `2026-08-16 13:10:02`; `max(length(message))=103` ⇒ ‏ימות מאחדת ‏SMS ‏מרובה-מקטעים ‏לשורה אחת |
| 4 | 🔴 **`grep -c PAT file \|\| echo 0` ‏מחזיר `"0\n0"` ‏כשהקובץ קיים ואין התאמות** ‏— ‏כלומר בדיוק במצב-ההצלחה — **‏וכשהקובץ חסר הוא מחזיר `0` ‏ועובר ריק** | `v="$(grep -c 'WEBHOOK_RAW' /tmp/empty-probe.log 2>/dev/null \|\| echo 0)"` ‏על קובץ ריק, ‏ואז על קובץ שאינו קיים | `value=[0`↵`0]` → `NOT-EQUAL-0` · `value2=[0]` → `EQUALS-0` |
| 5 | 🔴 **‏כשטבלת `messages` ‏חסרה, ‏ה-webhook מחזיר 500** — ‏זה מסלול-אובדן-ההודעה | `curl` ‏חתום ‏לפני `DROP TABLE`, ‏אחריו, ‏ואז `d1 execute --file=migrations/0001…` | `לפני DROP → HTTP=200` · `אחרי DROP → HTTP=500` · `execute --file exit=0` · `שורות אחרי שחזור: [{'n': 0}]` |
| 6 | 🔴 **‏משתנה-סביבה בהשקה גובר על `.env` ‏ומגיע ל-`$env/dynamic/private`** — end-to-end, ‏לא בקריאת-קוד | ‏שרת על 5274 ‏עם `ZADARMA_ALLOWED_IPS=1.2.3.4`, ‏ואותו POST ‏חתום ‏לשני השרתים | `עם ZADARMA_ALLOWED_IPS=1.2.3.4 בהשקה → 401` · `לשם השוואה, שרת 5273 → 200` |
| 7 | 🔴 **‏סעיף 4 ‏של השער עבר ריק**: ‏ב-D1 ‏שכבר מכיל את 53 ‏שורות ימות, ‏שתי קריאות `/api/sync` ‏מחזירות `inserted=0` | `curl -X POST … /api/sync` ‏על ה-base | `inserted= 0  errors= []`. ‏ואחרי `DELETE … provider='yemot'`: `inserted= 53  errors= []` |
| 8 | ‏בסיס נקי | `npm run check` · `npm run test:unit` · `npm run build` (Node 22) | `svelte-check found 0 errors and 0 warnings` · `# pass 68 # fail 0` · `✓ built in 7.63s` + `✔ done` |
| 9 | `gate-m2m-api.sh` **‏ירוק על ה-base** ⇒ ‏שער אי-רגרסיה תקף | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | ‏כל הסעיפים `✓` · `GATE: PASS` |
| 10 | 🔴 **`gate-webhook.sh` ‏שורה 3 ‏קידדה את הבאג עצמו** — "‏מסירה חוזרת אינה מכפילה"‏, `N2=1` | `GATE_PORT=5273 ./dev/gate-webhook.sh` ‏על ה-base (‏לפני התיקון) | `POST #2 → HTTP 200 · rows(T) → 1   (דרוש 200 ו-1)` · `GATE: PASS` |
| 11 | ‏מסלול-הכתיבה ‏**‏בקוד-מוצר**: `insertMessage` ‏נקרא רק מה-webhook, `insertMessages` ‏רק מהמשיכה | `grep -rn "insertMessage\|insertMessages" src/ --include='*.ts' --exclude='*.test.ts' \| grep -v 'db/'` | `src/routes/api/webhook/[provider]/+server.ts:93:    await db.insertMessage(message, provider.name);` · `src/lib/server/sms-service.ts:61:                const n = await db.insertMessages(messages, provider.name);` — **‏שתי שורות ‏בדיוק**. (‏ה-grep ‏הרחב ‏מחזיר 23 ‏שורות, ‏רובן ‏הגדרות ‏ב-`db/` ‏וקריאות ‏מ-`mock.test.ts` — ‏אביגיל r1 ‏ממצא 8) |
| 12 | 🔴 ‏**‏זדרמה ‏רשומה ‏ב-`getProviders()`** ⇒ `/api/sync → pullProviders → insertMessages(…, 'zadarma')` ‏הוא מסלול **‏חי**, ‏שעקר היום רק בגלל `return []` | `sed -n '60,65p' src/lib/server/providers/zadarma.ts` · `providers/index.ts:10` | ‏שש שורות, ‏כלשונן: `‹ריקה›` · `    async fetchMessages(): Promise<Message[]> {` (61) · `        // זדרמה עובד רק ב-push (webhook), אין API לשליפת הודעות` (62) · `        return [];` (63) · `    }` (64) · `‹ריקה›` (65) |
| 13 | ‏בדיקת-החיווט מול D1 ‏אמיתי **‏רצה ואדומה** ‏על ה-base | `node dev/probe-bump.mjs` | `PROBE_BUMP: rows=1 dates=000 dropped=no` — **‏ההודעה השנייה נבלעה בשקט ‏ולא השאירה ראיה**, ‏בדיוק כמו עובדה 2 ‏אבל דרך ‏הקוד ‏האמיתי (‏הפלט המלא בעובדה 17) |
| 14 | DoD 11 ‏המתוקן ‏באמת ריק ‏על ה-base | `grep -rn "'zadarma'\|\"zadarma\"" src/lib/server/db/ --include='*.ts' --exclude='*.test.ts'` | ‏פלט ריק, `exit=1` |
| 15 | 🔴 **‏יבוא יחסי חסר-סיומת ב-`d1.ts` ‏מפיל את `probe-bump.mjs`** — ‏כלומר את סעיף 6 ‏של השער, ‏לצמיתות | ‏הוספתי זמנית `import { dbLogger } from '../logger';` ‏ל-`d1.ts` ‏האמיתי ‏והרצתי `node dev/probe-bump.mjs` | `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/user/Projects/InboxSMS/src/lib/server/logger' imported from /home/user/Projects/InboxSMS/src/lib/server/db/d1.ts` · ‏ומה ש-`bumpprobe()` ‏מחזיר: `ERR` · **‏ובמקביל `npm run check` → `0 errors and 0 warnings`** ⇒ ‏מלכודת בלתי-נראית |
| 16 | **‏עם הסיומת — ‏הכול תקין**, ‏בשני הכלים | ‏אותו ניסוי עם `from '../logger.ts';` (‏ובנוסף **‏קריאת-לוג זמנית** `dbLogger.error(…, 'WEBHOOK_INSERT_DROPPED')`, ‏כדי לבדוק גם את מנגנון-הלכידה) | `node dev/probe-bump.mjs` ‏רץ ‏ומדפיס `PROBE_BUMP: …` · `npm run check` → `0 errors and 0 warnings` · ‏הסמן נתפס בפלט **‏בזכות הקריאה הזמנית**. ⚠️ ‏ה-base ‏עצמו אינו קורא ל-`dbLogger` ‏כלל ⇒ ‏שם `dropped=no` (‏עובדות 13, 17). ‏אביגיל אימתה ב-`npm run build` ‏תחת Node 22: **‏עובר, ‏ובלי כפילות pino ‏בבאנדל** |
| 17 | `probe-bump.mjs` ‏מדווח עכשיו גם על **‏הראיה** ‏שנשארת מהודעה שנפלה, ‏ואדום על ה-base ‏בשתי גרסאות Node | `node dev/probe-bump.mjs` ‏תחת 22 ‏ותחת 25 | `rows=1 dates=000 dropped=no` ‏בשתיהן |

### ‏המסקנה המחייבת ‏מ-1, ‏מ-2 ‏ומ-3

‏פקודת-המשימה §8ב ‏מבקשת שדדופ ימות יהיה **‏מדויק** ‏על
`(provider, source, destination, message, receive_date)`. ‏האילוץ שכבר בסכימה
‏הוא **‏שלישייה**, ‏והוא **‏מכיל** ‏את החמישייה: ‏כל כפילות-חמישייה היא בהכרח גם
‏כפילות-שלישייה. ‏מכאן שתי מסקנות שחייבות להיכנס לקוד:

1. **‏אל תוסיף פרדיקט חמישייה ב-SQL ‏של `insertMessages`.** ‏הוא לא יוכל לדחות דבר
   ‏שהאילוץ לא דוחה ⇒ ‏שורת-קוד שאי אפשר להפיל, ‏בדיוק הדפוס שהפרויקט הזה נלחם בו.
   **‏מפתח-הדדופ של ימות הוא האילוץ**, ‏והקוד יאמר זאת בהערה.
2. **‏האילוץ חל גם על זדרמה**, ‏ושם הוא **‏כן** ‏יכול לבלוע (‏עובדה 2): ‏שתי מסירות
   ‏שנוחתות באותה מילישנייה חולקות `source` ‏ו-`receive_date` (‏שנגזר מ-`Date.now()`
   ‏בזמן הפרסור — `zadarma.ts:163`). "‏כל webhook = ‏הודעה"‏ ‏מחייב לטפל בזה
   ‏(Commit 2, `insertWithBump`) ‏ולא להסתפק ב-`INSERT OR IGNORE` ‏אילם. **‏דרך HTTP ‏אי אפשר
‏לכפות התנגשות כזאת** — `receive_date` ‏נגזר מהשעון בזמן הפרסור — ‏ולכן היא נבדקת
‏בסעיף 6 ‏של השער, ‏שקורא ל-`D1MessageStore` ‏ישירות עם חותמת קבועה (‏עובדה 13).

‏הפער מ-§8ב ‏(‏שלישייה ‏במקום ‏חמישייה) **‏מודע ‏ומתועד** — ‏ראה §9 ‏ש"פ 1.

---

## §0.6 — ‏השערים: ‏מה תוקן בהם, ‏ולמה הם אדומים כמו שצריך

**‏אליעזר: ‏אל תכתוב שער חדש ‏ואל תשכתב את הקיימים.** ‏שניהם — ‏וגם `dev/probe-bump.mjs`
‏שסעיף 6 ‏קורא לו — ‏מקומטים בענף-ההרצה ‏ע"י מרדכי. ‏אם שורה נראית לך שגויה — §7.

### `dev/gate-dedup.sh` — ‏שלושה פגמים תוקנו, ‏שני סעיפים נוספו

| # | ‏הפגם בגרסה המקורית | ‏מה נעשה | ‏הראיה |
|---|---|---|---|
| 1 | 🔴 **‏שורה 3 ‏לא יכלה לעבור לעולם.** `grep -c … \|\| echo 0` ‏מחזיר `"0\n0"` ‏במצב-ההצלחה ‏(‏קובץ קיים, ‏אפס התאמות) ⇒ `chk` ‏משווה `"0\n0"` ‏ל-`"0"` ‏ונופל. ‏ובקובץ חסר ‏הוא מחזיר `0` ‏ועובר ריק — ‏כלומר `GATE_PORT` ‏שגוי ‏היה מייצר ‏ירוק כוזב | ‏עזרת `cnt()`: `ERR` ‏אם הלוג חסר, ‏אחרת `grep -cE` ‏בלי fallback. ‏בנוסף — ‏**‏חלון-שורות**: ‏השער סופר רק מה שנוסף ללוג ‏מתחילת הריצה ‏(`FROM=$(wc -l …)+1`), ‏כך שלוג ישן לא ‏משתיק ולא מרעיל | ‏עובדה 4 |
| 2 | 🔴 **‏סעיף 4 (‏ימות) ‏עבר ריק.** ‏ה-D1 ‏המקומי כבר מכיל את 53 ‏השורות ⇒ ‏שתי הקריאות מחזירות `inserted=0` ‏ו-`A1=A2` ‏מתקיים ‏בלי ששום מסלול-הכנסה רץ. ‏אם ימות לא נגישה — ‏אותו ירוק | ‏הסעיף ‏מנקה `provider='yemot'`, ‏ואז דורש **‏שתי** ‏שורות: `סנכרון ראשון הכניס שורות` (A1 > B4) ‏ורק אז `A1 = A2` | ‏עובדה 7 |
| 3 | 🔴 **‏חור אנטי-מחיקה.** ‏סעיף 3 ‏("‏אין סמני-מדידה בלוג"‏) ‏עובר **‏גם אם קוד המדידה נמחק** — ‏וזו הפרת האילוץ ‏מס' 1 ‏של פקודת-המשימה | **‏סעיף 5 ‏חדש**: ‏השער מרים בעצמו שרת שני על `GATE_PORT2` ‏עם `DEBUG_WEBHOOK_RAW=1 DEBUG_RETRY_PROBE=1`, ‏ודורש ש-`WEBHOOK_RAW` ‏ו-`ZADARMA_PROBE_PAYLOAD` ‏יופיעו בלוג ‏ו-`RETRYPROBE` ‏יחזיר 500. ‏מכבה רק PIDs ‏שהוא השיק | §3.1 ‏של פקודת-המשימה |
| 4 | ‏סעיף 3 ‏חיפש `WEBHOOK_RAW` ‏בלבד, ‏בעוד `zadarma.ts` ‏מדפיס עוד **‏שני** ‏פרובים ‏עם תוכן ההודעה ‏והחתימה | ‏התבנית היא `WEBHOOK_RAW\|ZADARMA_PROBE_SIG\|ZADARMA_PROBE_PAYLOAD\|RETRYPROBE_500` | `zadarma.ts:97,141` |
| 5 | ‏"‏לעולם לא 500"‏ ‏נבדק רק על **‏קלט פגום** — ‏ולא על **‏כשל כתיבה**, ‏שהוא המסלול היחיד שבו 500 = ‏הודעה אבודה | ‏שורה חדשה בסעיף 2: `DROP TABLE` → POST → ‏חייב 200 → ‏שחזור ב-`execute --file`. ‏נמדד 500 ‏על ה-base | ‏עובדה 5 |
| 6 | 🔴 **‏אביגיל r1 ‏ממצא 4 — ‏חור-כיסוי, ‏לא טעות.** ‏אף שורה, DoD ‏או מוטציה ‏לא נגעו ב-`insertWithBump` **‏שבתוך `d1.ts`**. ‏סעיף 1 ‏שולח שלוש מסירות עם `sleep 1` ⇒ ‏החותמות לעולם אינן מתנגשות; `dedup.test.ts` ‏בודק פונקציה טהורה; `mock.test.ts` ‏בודק MockDB. ‏מימוש שמוותר על ה-bump ‏ב-D1 ‏עובר **‏הכול** — ‏וזה בדיוק המסלול של הייצור | **‏סעיף 6**: `dev/probe-bump.mjs` ‏מרים D1 ‏אמיתי ב-miniflare, ‏מריץ את `D1MessageStore` ‏עם חותמת **‏קבועה** ‏ארבע פעמים, ‏ודורש `rows=3 dates=000,001,002 dropped=yes`. ‏דטרמיניסטי לחלוטין — ‏בלי מרוצי-שעון. ‏אביגיל אימתה: ‏שלוש הרצות רצופות ‏ושתי הרצות מקבילות — ‏פלט זהה; ‏ללא יתומים; ‏ותופס גם `MAX_INSERT_ATTEMPTS≠3`, ‏קידום ‏שאינו 1ms, ‏ו-`attempt` ‏שאינו בודק `meta.changes` | ‏עובדות 13, 17 |
| 8 | **`WEBHOOK_INSERT_DROPPED` ‏לא אומת ע"י דבר** ⇒ ‏מימוש שמחזיר `null` ‏**‏בשקט**, ‏בלי שום ראיה שנשארת מההודעה שנפלה, ‏עבר את סעיף 6 | ‏הסקריפט לוכד את פלט הלוגר ‏ומדווח `dropped=yes/no`; ‏השער דורש `yes` | ‏אביגיל r2 ‏ממצא 8 |
| 7 | ‏מחיקת `ZADARMA_PROBE_SIG` ‏לבדו הייתה עוברת את כל השער (‏סעיף 3 ‏בודק **‏היעדר**, ‏וסעיף 5 ‏בדק רק PAYLOAD) | ‏שורה **‏נפרדת** ‏בסעיף 5 ‏ל-`ZADARMA_PROBE_SIG` | ‏אביגיל r1 ‏ממצא 5 |

**‏הרצה על ה-base** (‏קצה ענף-ההרצה, ‏שרת פיתוח על 5273) — ‏הפלט המלא, ‏כלשונו:

```
PORT=5273 · DBGPORT=5275 · LOG=/tmp/gate-dev.log (משורה 2064) · SECRET len=20 · KEY len=15 · RUN=2703465
--- 1. זדרמה: כל מסירה נשמרת (אין דדופ) ---
    ✗ שלוש מסירות → שלוש שורות 1 (צפוי 3)
--- 2. ה-webhook לעולם לא 500 ---
    ✓ גוף שאינו form → 4xx               400
    ✓ result פגום → 200                      200
    ✗ טקסט RETRYPROBE נשמר כרגיל      500 (צפוי 200)
    ✗ כתיבת D1 שנכשלת → 200           500 (צפוי 200)
--- 3. מדידה כבויה כברירת מחדל ---
    ✗ אין סמני-מדידה בלוג          17 (צפוי 0)
--- 4. ימות: סנכרון ראשון מכניס, שני לא מכפיל ---
    ✓ סנכרון ראשון הכניס שורות yes
    ✓ סנכרון שני לא מוסיף שורות 53
--- 5. מדידה נדלקת בדגל (הקוד עטוף, לא מחוק) ---
    ✓ DEBUG_WEBHOOK_RAW=1 → WEBHOOK_RAW בלוג yes
    ✓ DEBUG_WEBHOOK_RAW=1 → פרובי זדרמה בלוג yes
    ✓ DEBUG_WEBHOOK_RAW=1 → חתימת זדרמה בלוג yes
    ✓ DEBUG_RETRY_PROBE=1 → RETRYPROBE נותן 500 500
--- 6. חיווט insertWithBump מול D1 אמיתי (miniflare) ---
    ✗ ארבע מסירות באותה חותמת → שלוש שורות rows=1 dates=000 dropped=no (צפוי rows=3 dates=000,001,002 dropped=yes)
GATE: FAIL
EXIT=1
```

**13 ‏שורות: 5 ‏אדומות, 8 ‏ירוקות.** ‏האדומות הן בדיוק מה שהסלייс משנה.
‏הירוקות הן **‏אי-רגרסיה במכוון**, ‏ובכללן ‏ארבע השורות של סעיף 5 ‏— ‏שירוקות על ה-base
‏מעצם הגדרתן (‏שם קוד המדידה עדיין ‏בלתי-מותנה) ‏ותפקידן ליפול ‏אם אליעזר **‏ימחק** ‏אותו.
‏המוטציות שמוכיחות זאת הן M4 ‏ו-M4ב (§5).

### `dev/gate-webhook.sh` — ‏שורה 3 ‏הופכה

‏שורת-השער של הסלייס הקודם, `rows(T) → 1` ‏אחרי מסירה שנייה, ‏**‏קידדה את הבאג**:
‏זה בדיוק המנגנון שבלע שש הודעות אמיתיות בייצור. ‏אחרי המדידות של §8א ‏מסירה שנייה
‏היא **‏הודעה שנייה** ⇒ `N2=2`. ‏הפלט על ה-base ‏אחרי ההיפוך — ‏אדום בשורה 3 ‏בלבד:

```
--- שורה 3: מסירה חוזרת נשמרת (זדרמה — אין דדופ) ---
    POST #2 → HTTP 200 · rows(T) → 1   (דרוש 200 ו-2)
…
GATE: FAIL
```

‏שורות 1, 4-8 ‏ירוקות. **‏שים לב מה הן כן ומה הן לא**: אחרי הסלייס אין פרדיקט-דדופ
‏בכלל, ‏ולכן שורות 5-7 (`T2`/`T3`/`T4`) ‏הן **‏בדיקות-צורה** — ‏הן יעברו בכל מימוש
‏ששומר הכול, ‏ואינן מודדות יותר "‏השתתפות בפרדיקט"‏ (‏אביגיל r1 ‏ממצא 11). ‏כוח-האבחנה
‏האמיתי של השער הזה אחרי הסלייс מרוכז ב-**‏שורה 3** (‏מסירה חוזרת נשמרת), ‏ב-4 (400)
‏וב-8 (`result` ‏פגום → 200 ‏בלי שורה נוספת). ‏הוא נשאר בריצה כשער-אי-רגרסיה,
‏לא ככיסוי-דדופ.

---

## §1 — ‏מטרה

‏אחרי הסלייס, ‏הודעת SMS ‏שהגיעה לתיבה **‏מופיעה בה**. ‏שתי מסירות של אותו טקסט
‏מאותו שולח, ‏דקה זו אחר זו, ‏הן שתי שורות — ‏כי אצל זדרמה ‏מסירה שנייה היא באמת
‏הודעה שנייה. ‏במקביל, ‏משיכה חוזרת מימות עדיין לא מכפילה כלום. ‏ובקצה השני:
‏webhook שנתקל בתקלה פנימית לא מחזיר 500 ‏ולא מאבד את ההודעה בשקט — ‏הוא רושם
‏את הגוף המלא ללוג ‏ומחזיר 200.

---

## §2 — Scope

| ‏פיצ'ר | ‏כן/לא | ‏לאן |
|---|---|---|
| ‏הפרדת מדיניות הדדופ ‏לפי מסלול (webhook ‏מול משיכה) | ✅ | ‏בסלייס הזה |
| ‏מחיקת `DEDUP_WINDOW_MS` ‏ו-`dedupCutoff` | ✅ | ‏בסלייס הזה |
| ‏טיפול בהתנגשות `UNIQUE` ‏במסלול ה-webhook (`insertWithBump`) | ✅ | ‏בסלייс הזה |
| ‏הקשחת ה-webhook: ‏לעולם לא 500 | ✅ | ‏בסלייс הזה |
| ‏עטיפת קוד המדידה בדגלים | ✅ | ‏בסלייс הזה |
| **‏מחיקת קוד המדידה** | ❌ | **‏אסור** — §3.1 ‏של פקודת-המשימה |
| ‏שינוי `UNIQUE(source, receive_date, provider)` ‏בסכימה | ❌ | ‏מחוץ ל-scope (§2 ‏של פקודת-המשימה) + §9 ‏ש"פ 1 |
| ‏מיגרציה חדשה ‏מכל סוג | ❌ | ‏כנ"ל |
| ‏הפרדת ה-webhook ל-Worker נפרד | ❌ | ‏מחוץ ל-scope |
| ‏פריסה לייצור | ❌ | ‏סלייс אחר. ‏שש ההודעות שנבלעו **‏אינן ניתנות לשחזור** |
| ‏שינוי UI / ‏רכיבי Svelte | ❌ | ‏אין UI ‏חדש ⇒ ‏אין פריוויו |

> ‏זו לא טבלת TODO. ‏זו הגנה מ-scope creep.

---

## §3 — Architecture diagram

```
                    POST /api/webhook/zadarma                 POST /api/sync
                              │                                     │
                              ▼                                     ▼
        ┌──────────────────────────────────────┐        ┌───────────────────────┐
        │ routes/api/webhook/[provider]        │        │ sms-service           │
        │   ① rawBody = clone().text()         │        │   pullProviders()     │
        │   ② if (isDebugOn(DEBUG_WEBHOOK_RAW))│ ← עטוף │                       │
        │        log WEBHOOK_RAW               │        └───────────┬───────────┘
        │   ③ if (isDebugOn(DEBUG_RETRY_PROBE) │ ← עטוף             │
        │        && raw~RETRYPROBE) → 500      │   (מחוץ ל-try!)    │
        │   ④ try { …verify/parse/save… }      │ ← חדש              │
        │     catch → log WEBHOOK_SAVE_FAILED  │                     │
        │             + גוף מלא → **200**      │                     │
        └───────────────────┬──────────────────┘                     │
                            │ insertMessage()                        │ insertMessages()
                            ▼                                        ▼
        ┌────────────────────────────────────┐   ┌─────────────────────────────────┐
        │ D1MessageStore.insertMessage       │   │ D1MessageStore.insertMessages   │
        │ ⛔ אין דדופ. כל מסירה = שורה       │   │ 🔑 INSERT OR IGNORE — האילוץ    │
        │ insertWithBump(rd, attempt)        │   │    UNIQUE(source,receive_date,  │
        │  ├ הצליח → סיום                    │   │    provider) **הוא** המפתח.     │
        │  ├ UNIQUE תפוס → rd+1ms, שוב       │   │    ללא שינוי מהיום.             │
        │  └ 3 כישלונות → log DROPPED        │   └─────────────────────────────────┘
        └────────────────────────────────────┘
                            │
                            ▼
        ┌────────────────────────────────────────────────────────────────┐
        │ db/dedup.ts  ← נכתב מחדש                                       │
        │   נמחק:  DEDUP_WINDOW_MS · dedupCutoff() · DEDUP_COLUMNS       │
        │   נוסף:  UNIQUE_COLUMNS · uniqueTuple() · bumpReceiveDate()    │
        │          insertWithBump() · MAX_INSERT_ATTEMPTS                │
        │   טהור — נטען ישירות ב-node --test (יבוא יחסי עם .ts)          │
        └────────────────────────────────────────────────────────────────┘

        pure/debugFlags.ts  ← חדש:  isDebugOn(value) === (value === '1')
```

**‏המסלול הוא המדיניות.** ‏אין `switch (provider)` ‏בקוד-מוצר: `insertMessage` ‏נקרא רק
‏מה-webhook (push) ‏ו-`insertMessages` ‏רק מהמשיכה (pull) — ‏עובדה 11.

> 🔴 **‏אבל המיפוי לספקים אינו 1:1 ‏מבנית.** ‏זדרמה **‏רשומה** ‏ב-`getProviders()`
> (`providers/index.ts:10`), ‏ולכן `POST /api/sync → pullProviders → insertMessages(…, 'zadarma')`
> ‏הוא מסלול **‏חי**. ‏הוא עקר היום **‏רק** ‏מפני ש-`ZadarmaProvider.fetchMessages()` ‏מחזירה
> `[]` (`zadarma.ts:61-64`, ‏עובדה 12) — ‏לא מפני שהוא לא קיים. ‏ביום שזדרמה תקבל API
> ‏לשליפה, ‏היא תקבל **‏אוטומטית** ‏את מדיניות המשיכה. ‏זו התנהגות נכונה (‏משיכה חוזרת
> ‏באמת צריכה מפתח), ‏אבל היא חייבת להיות **‏מוצהרת** — ‏הערה בגוף `dedup.ts`, §4 Commit 2.

---

## §4 — Commits ‏בסדר

### Commit 1 — ‏דגלי-מדידה, ‏מודול טהור (approach: **tdd**)

**‏קבצים חדשים**:
- `src/lib/pure/debugFlags.ts`
- `src/lib/pure/debugFlags.test.ts`

**API skeleton** (‏החתימה המדויקת — ‏אסור לשנות):

```ts
/**
 * דגלי-מדידה. פקודת-המשימה §8ג: הדגל כבוי כשהמשתנה חסר או אינו `1`.
 * מודול טהור — ראו את הערת-הפתיחה ב-`phone.ts`.
 */
export function isDebugOn(value: string | undefined): boolean;
```

**‏מימוש**: `return value === '1';` — ‏השוואה מדויקת, ‏בלי `trim`, ‏בלי `Boolean()`,
‏בלי `'true'`. ‏פקודת-המשימה נועלת את זה: "‏שניהם כבויים כשהמשתנה חסר או אינו `1`"‏.

**‏טסטים (‏נכתבים ראשונים, ‏נופלים, ‏ואז המימוש)** — ‏בסגנון `apiKey.test.ts`,
‏יבוא `from './debugFlags.ts'` (‏סיומת חובה):

| # | ‏קלט | ‏צפוי |
|---|---|---|
| 1 | `'1'` | `true` |
| 2 | `undefined` | `false` |
| 3 | `''` | `false` |
| 4 | `'0'` | `false` |
| 5 | `'true'` | `false` |
| 6 | `' 1'` ‏ו-`'1 '` | `false` (‏רווח אינו מנוקה — ‏במכוון) |
| 7 | `'11'` | `false` |

**Verification**: `npm run test:unit` ‏עובר · `npm run check` ‏נשאר 0/0.

---

### Commit 2 — ‏מדיניות דדופ לפי מסלול (approach: **tdd**)

**‏קבצים שמשתנים**:
- `src/lib/server/db/dedup.ts` — **‏נכתב מחדש**
- `src/lib/server/db/d1.ts` — `insertMessage` ‏בלבד; `insertMessages` **‏לא נגע**
- `src/lib/server/db/mock.ts` — `insertMessage` ‏ו-`violatesUnique`; `insertMessages` **‏לא נגע**
- `src/lib/server/db/mock.test.ts` — ‏טסט 1 ‏מתהפך + ‏שלושה חדשים

**‏קובץ חדש**:
- `src/lib/server/db/dedup.test.ts`

**DELETE block**:
> DELETE ‏מ-`src/lib/server/db/dedup.ts`: ‏הקבועים ‏והפונקציות
> `DEDUP_WINDOW_MS` (grep anchor: `DEDUP_WINDOW_MS`), `dedupCutoff` (anchor: `export function dedupCutoff`),
> `DEDUP_COLUMNS` (anchor: `export const DEDUP_COLUMNS`), `DedupTuple`, `dedupTuple`.
> ‏אחרי הקומיט: `grep -rn 'DEDUP_WINDOW_MS\|dedupCutoff\|dedupTuple\|DEDUP_COLUMNS' src/` **‏ריק**.
> (`docs/` ‏ו-`plans/` ‏מזכירים אותם היסטורית — ‏אל תיגע בהם ‏חוץ מ-`walkthrough.md` ‏בקומיט 4.)

**API skeleton של `dedup.ts`** (‏החתימות מדויקות; ‏ההערות הן חלק מהתוצר):

```ts
import type { Message } from '$lib/types';

/**
 * מדיניות הדדופ — לפי **מסלול**, לא היוריסטיקה משותפת (פקודת-המשימה §8ב).
 *
 * זדרמה (webhook / push): מוסרת כל הודעה **פעם אחת** ואינה מנסה שוב — נמדד
 *   בייצור: 7 שליחות ↔ 7 מסירות, ושתי מסירות שקיבלו 500 לא חזרו ב-35 דקות.
 *   ⇒ **אין דדופ.** כל webhook הוא הודעה. הדדופ הקודם (השוואת תוכן בחלון של
 *   10 דקות) בלע שש הודעות אמיתיות בייצור.
 *
 * ימות (משיכה / pull): מחזירה את 100 האחרונות בכל משיכה, עם `receive_date`
 *   **זהה בכל משיכה** ⇒ דדופ **מדויק על מפתח**, לא על חלון-זמן.
 *
 * 🔴 מפתח-הדדופ של ימות הוא `UNIQUE(source, receive_date, provider)` שבסכימה
 * (`migrations/0001`), ולא החמישייה ש-§8ב מונה. השלישייה **מכילה** את החמישייה:
 * כל כפילות-חמישייה היא גם כפילות-שלישייה. לכן פרדיקט חמישייה ב-SQL לא יוכל
 * לדחות דבר שהאילוץ לא דוחה — שורת-קוד שאי אפשר להפיל. **אל תוסיף אותו.**
 * הכיוון ההפוך אינו נכון (שתי הודעות שונות מאותו שולח באותה חותמת נבלעות),
 * והחלפת האילוץ מחייבת בניית-טבלה-מחדש — מחוץ ל-scope. ראו §9 ש"פ 1 בבריף.
 *
 * ⚠️ המדיניות נגזרת מה**מסלול**, לא משם-הספק: `insertMessage` = webhook = push,
 * `insertMessages` = משיכה = pull. זדרמה **רשומה** ב-`getProviders()` ולכן היא כבר
 * יושבת גם על מסלול המשיכה — עקרה רק כל עוד `fetchMessages()` מחזירה `[]`
 * (`providers/zadarma.ts`). ביום שיהיה לה API לשליפה, היא תקבל את מדיניות-המפתח
 * אוטומטית. זו ההתנהגות הרצויה; היא רשומה כאן כדי שלא תתגלה כהפתעה.
 */
export const UNIQUE_COLUMNS = ['source', 'receive_date', 'provider'] as const;

export type UniqueTuple = Record<(typeof UNIQUE_COLUMNS)[number], string>;

export function uniqueTuple(m: Message, provider: string): UniqueTuple;

/** מספר הניסיונות המרבי להכנסת מסירת-webhook יחידה. */
export const MAX_INSERT_ATTEMPTS = 3;

/**
 * מקדם חותמת **ISO-Z** במילישניות. מחרוזת שאינה ISO-Z (למשל הפורמט הערום של
 * ימות, `2026-08-16 13:10:02`) מוחזרת **כמות שהיא** — פרסינג שלה תלוי-TZ
 * וסוטה ב-3 שעות בין המכונה הזאת לבין ריצת Workers.
 */
export function bumpReceiveDate(iso: string, ms?: number): string;

/**
 * 🔴 האילוץ חל גם על זדרמה, ושם הוא **כן** יכול לבלוע: שתי מסירות שנוחתות
 * באותה מילישנייה חולקות `source` ו-`receive_date` (שנגזר מ-`Date.now()`
 * ב-`zadarma.ts`). "כל webhook = הודעה" מחייב לטפל.
 *
 * מריץ את `attempt` עד `MAX_INSERT_ATTEMPTS` פעמים; אחרי כל דחייה החותמת
 * מקודמת במילישנייה. מחזיר את החותמת **שנשמרה בפועל**, או `null` אם כולן נדחו.
 * אם הקידום אינו מזיז את המחרוזת (קלט שאינו ISO-Z) — עוצר מיד, בלי לולאה עקרה.
 */
export function insertWithBump(
	receiveDate: string,
	attempt: (receiveDate: string) => Promise<boolean>
): Promise<string | null>;
```

> **‏יבואים**: `dedup.ts` ‏מייבא **‏רק** `import type { Message }` — ‏יבוא-טיפוס נמחק
> ‏ב-type-stripping, ‏ולכן הקובץ נטען ישירות ב-`node --test`. `d1.ts`/`mock.ts` ‏מייבאים
> ‏ממנו **‏עם סיומת**: `from './dedup.ts'`. ‏אל תוסיף ל-`dedup.ts` ‏או ל-`mock.ts` ‏יבוא
> **‏ערכי** ‏מ-`$lib/*` — ‏ה-alias ‏אינו קיים ב-`node --test` ‏והוא נופל ב-`ERR_MODULE_NOT_FOUND`.
>
> ⛔ **‏משיכת טענה (‏אביגיל r1 ‏ממצא 9)**: r1 ‏של הבריף הוסיף לרשימת-האיסור גם יבוא
> ‏מ-`../logger`, ‏בטענה שהוא "‏שובר את `node --test`"‏. **‏זה שגוי ‏ולא נמדד.** ‏אביגיל
> ‏מדדה: `import('src/lib/server/logger.ts')` ‏נטען בהצלחה עם pino. ‏ההנחיה ש-`mock.ts`
> ‏לא ייבא logger נשארת בתוקף — ‏אבל כ**‏בחירה** (‏פשטות, ‏וטסטים בלי רעש-לוגים),
> ‏לא כאילוץ טכני.
>
> ⚠️ **‏שתי שורות-יבוא משתנות בקומיט הזה**, ‏אף שהכותרות אומרות "‏שיטה אחת בלבד"‏:
> `d1.ts:3` (`DEDUP_COLUMNS, dedupCutoff, dedupTuple` → `insertWithBump`) ‏ו-`mock.ts:3`
> (→ `UNIQUE_COLUMNS, uniqueTuple, insertWithBump`). ‏שתיהן **‏עם סיומת `.ts`**.
> ‏ה-DELETE block ‏אוכף זאת ממילא, ‏ו-typecheck ‏תופס מיד (‏אביגיל r3 ‏ממצא 5).

**`d1.ts` — `insertMessage` ‏בלבד**:

```ts
async insertMessage(message: Message, provider: string): Promise<void> {
    // ⛔ אין דדופ במסלול ה-webhook. ראו את הערת-הפתיחה ב-dedup.ts.
    const sql =
        'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) ' +
        'VALUES (?, ?, ?, ?, ?)';
    const stored = await insertWithBump(message.receive_date, async (rd) => {
        const res = await this.db.prepare(sql)
            .bind(message.message, message.source, message.destination, rd, provider).run();
        return res.meta.changes > 0;
    });
    if (stored === null) {
        dbLogger.error({ provider, source: message.source, receive_date: message.receive_date },
            'WEBHOOK_INSERT_DROPPED');
        return;
    }
    if (stored !== message.receive_date) {
        dbLogger.warn({ provider, from: message.receive_date, to: stored },
            'התנגשות UNIQUE — החותמת קודמה');
    }
}
```

- 🔴 **`dbLogger` ‏מיובא ‏מ-`'../logger.ts'` — ‏עם סיומת.** ‏זו **‏חריגה מודעת** ‏ממוסכמת
  ‏הריפו לקבצי שרת (`db/index.ts:2`, `kv/index.ts:2`, `providers/zadarma.ts:4` — ‏כולם
  ‏חסרי-סיומת), ‏והנימוק מדוד: `dev/probe-bump.mjs` ‏טוען את `d1.ts` ‏ב-**node נקי**,
  ‏לא דרך Vite, ‏ושם אין extension-resolution. ‏בלי הסיומת ‏סעיף 6 ‏של השער מדווח `ERR`
  **‏לצמיתות** — ‏גם על מימוש נכון לחלוטין — ‏בעוד `npm run check` ‏נשאר ירוק ‏ולא מרמז דבר
  (‏עובדות 15-16; ‏אביגיל r2 ‏ממצא 1). ‏אותו לקח כבר תועד ב-`walkthrough.md:286` ‏עבור
  `dedup.ts`. **‏אל "‏תסדר"‏ ‏את היבוא הזה.**
- `res.meta.changes` — ‏אותו שדה ש-`insertMessages` ‏כבר משתמש בו ‏(`d1.ts:39`).
- **`insertMessages` ‏נשאר בית-בית כפי שהוא**, ‏פרט להערה קצרה מעליו:
  "‏מפתח-הדדופ הוא האילוץ `UNIQUE(source, receive_date, provider)`. **‏לא** ‏מקדמים
  ‏כאן חותמת — ‏קידום היה הופך כל משיכה חוזרת ל-53 ‏שורות חדשות."‏

**`mock.ts`**:

```ts
private violatesUnique(m: Message, provider: string): boolean {
    const t = uniqueTuple(m, provider);
    return this.messages.some((x) =>
        UNIQUE_COLUMNS.every((c) => uniqueTuple(x, x.provider)[c] === t[c]));
}

/** מסירה בודדת (webhook) — **אין דדופ**. רק האילוץ, ואיתו קידום-חותמת. */
async insertMessage(message: Message, provider: string): Promise<void> {
    await insertWithBump(message.receive_date, async (rd) => {
        const candidate = { ...message, receive_date: rd };
        if (this.violatesUnique(candidate, provider)) return false;
        this.push(candidate, provider);
        return true;
    });
}
```

`insertMessages` **‏לא נגע**.

**‏טסטים חדשים ב-`dedup.test.ts`** (‏יבוא `from './dedup.ts'`):

| # | ‏מקרה | ‏צפוי |
|---|---|---|
| 1 | `bumpReceiveDate('2026-08-22T14:34:25.666Z')` | `'2026-08-22T14:34:25.667Z'` |
| 2 | `bumpReceiveDate('2026-08-22T14:34:25.666Z', 5)` | `'2026-08-22T14:34:25.671Z'` |
| 3 | `bumpReceiveDate('2026-08-16 13:10:02')` — ‏הפורמט הערום של ימות | ‏מוחזר **‏כמות שהוא** |
| 4 | `bumpReceiveDate('שלום')` | ‏מוחזר כמות שהוא |
| 5 | `insertWithBump` ‏כשהניסיון הראשון מצליח | ‏מחזיר את החותמת המקורית · ‏`attempt` ‏נקרא **‏פעם אחת** |
| 6 | ‏החותמת הראשונה תפוסה | ‏מחזיר `+1ms` · ‏שתי קריאות |
| 7 | ‏שתי חותמות תפוסות | ‏מחזיר `+2ms` · ‏שלוש קריאות |
| 8 | ‏הכול תפוס | `null` · **‏בדיוק `MAX_INSERT_ATTEMPTS`** ‏קריאות |
| 9 | ‏חותמת שאינה ISO-Z ‏שנדחית | `null` · **‏קריאה אחת בדיוק** (‏אין לולאה עקרה) |

> ‏טסט 3 ‏הוא מה שמחזיק את `TZ=UTC npm run test:unit` ‏זהה ל-`TZ=Asia/Jerusalem`.

**‏שינויי `mock.test.ts`**:

| # | ‏מה | ‏למה |
|---|---|---|
| ‏טסט 1 | 🔴 **‏מתהפך**: "‏אותה הודעה פעמיים, `receive_date` ‏שונה בשנייה"‏ → ‏מ-1 ‏שורה ל-**2 ‏שורות**. ‏שנה גם את הכותרת | ‏זה הבאג עצמו |
| ‏טסט 6 | ‏הכותרת "‏מחוץ לחלון"‏ מאבדת משמעות — ‏נסח כ"‏אותה הודעה שעה אחרי → 2 ‏שורות"‏ ‏ומחק את הערת-`dedupCutoff` ‏שמעליו | ‏אין יותר חלון |
| ‏טסטים 2-5, 7, 8 | ‏ללא שינוי בערכים | ‏אי-רגרסיה |
| **‏חדש 9** | `insertMessage` ‏×2 ‏עם **‏אותה** `receive_date` ‏ואותו שולח, ‏טקסט שונה | 2 ‏שורות; ‏השנייה נושאת חותמת `+1ms` |
| **‏חדש 10** | `insertMessage` ‏×4 ‏עם אותו תוכן ‏וחותמות שונות | 4 ‏שורות |
| **‏חדש 11** | `insertMessages` ‏(‏ימות) ‏×2 ‏עם אותה רשימה בדיוק | ‏סה"כ ‏שורות = ‏אורך הרשימה; ‏הקריאה השנייה מחזירה `0` |

**Verification**:

```bash
npm run test:unit && TZ=UTC npm run test:unit && npm run check
```

---

### Commit 3 — ‏ה-webhook: ‏דגלים, ‏ולעולם לא 500 (approach: **integration** — ‏השער)

**‏קבצים שמשתנים**:
- `src/routes/api/webhook/[provider]/+server.ts`
- `src/lib/server/providers/zadarma.ts` — ‏שני הפרובים ‏בלבד
- `.env.example` — ‏תיעוד שני הדגלים

**‏מבנה ה-POST החדש** (‏הסדר קריטי):

```ts
export const POST: RequestHandler = async (event) => {
    const { request, params, getClientAddress } = event;

    // 🔬 RAW — נקרא תמיד (הגוף דרוש גם למסלול-הכשל למטה), נרשם רק בדגל.
    let rawBody = '';
    try {
        rawBody = await request.clone().text();
    } catch (e) {
        rawBody = `<לא ניתן לקרוא: ${e instanceof Error ? e.message : 'unknown'}>`;
    }
    if (isDebugOn(env.DEBUG_WEBHOOK_RAW)) {
        apiLogger.info({ /* ...בדיוק כפי שהיה היום... */ }, 'WEBHOOK_RAW');
    }

    // 🔬 RETRYPROBE — 500 מאולץ. **מחוץ ל-try** במכוון: זה 500 מכוון, ואסור
    // שה-catch יהפוך אותו ל-200. כבוי כברירת מחדל.
    if (isDebugOn(env.DEBUG_RETRY_PROBE) && rawBody.includes('RETRYPROBE')) {
        apiLogger.info({ cfRay: request.headers.get('cf-ray') }, 'RETRYPROBE_500');
        return new Response('probe: forced failure', { status: 500 });
    }

    try {
        // ...כל הגוף הקיים היום, בית-בית: getWebhookProvider → 404 · formData → 400 ·
        //    handleEcho · verifyWebhook → 401 · parseWebhook → 200 · getDB().insertMessage → OK
    } catch (error) {
        // 🔴 500 מה-webhook = הודעה שאבודה לתמיד: אין retry ואין API לשליפה חוזרת
        // (פקודת-המשימה §8א). הגוף המלא נרשם **בלי תלות בדגל** — הוא הראיה היחידה
        // שנשארת מהודעה שלא נכנסה ל-D1.
        apiLogger.error({
            provider: params.provider,
            error: error instanceof Error ? error.message : 'unknown',
            body: rawBody,
            clientIP: getClientAddress()
        }, 'WEBHOOK_SAVE_FAILED');
        return new Response('OK');   // ← לעולם לא 500
    }
};
```

- `isDebugOn` ‏מיובא ‏`from '$lib/pure/debugFlags'` (**‏בלי סיומת** — ‏מוסכמת הריפו
  ‏ליבוא `$lib/pure/*` ‏מ-`routes/` ‏ומ-`server/`).
- `env` ‏מיובא ‏`from '$env/dynamic/private'`.
- **‏הקודים הקיימים לא משתנים**: 404 ‏לספק לא מוכר, 400 ‏לגוף שאינו form, 401 ‏לאימות
  ‏שנכשל, 200 ‏לפרסור שנכשל. ‏רק **‏חריגה** ‏הופכת מ-500 ‏ל-200.
- `GET` ‏לא נגע.

**`zadarma.ts` — ‏שני הפרובים ‏בלבד** (‏אנקרים ל-grep):

| ‏אנקר | ‏מה עושים |
|---|---|
| `'ZADARMA_PROBE_SIG'` (‏שורה ~97) | ‏עוטפים את קריאת ה-`apiLogger.info` ‏ב-`if (isDebugOn(env.DEBUG_WEBHOOK_RAW)) { … }`. **‏ההערה `// 🔬 מדידה זמנית` ‏נשארת.** |
| `'ZADARMA_PROBE_PAYLOAD'` (‏הקריאה ‏פותחת ‏בשורה ~141, ‏הסמן ‏ב-145) | ‏כנ"ל |

> **‏למה שניהם תחת `DEBUG_WEBHOOK_RAW` ‏ולא תחת דגל שלישי**: ‏פקודת-המשימה §8ג ‏מונה
> ‏**‏שני** ‏דגלים ‏בדיוק. ‏שניהם רושמים ‏גוף-גולמי/‏חתימה של אותה בקשה, ‏כלומר אותה
> ‏משפחת-מדידה. ‏דגל שלישי הוא המצאה שאינה בפקודת-המשימה. ‏ראה §9 ‏ש"פ 2.
>
> ⚠️ `zadarma.ts` ‏צריך **‏שורת-יבוא חדשה**: `import { isDebugOn } from '$lib/pure/debugFlags';`
> (‏בלי סיומת — ‏הקובץ אינו נטען ב-node ‏נקי; `zadarma.ts:6` ‏הוא התקדים באותו קובץ).
> `env` ‏כבר מיובא שם (`zadarma.ts:3`).
>
> ⚠️ ‏אל תיגע ב-`apiLogger.info({ callerId, callerDid, resultKeys }, 'Zadarma: הודעת SMS חדשה')` —
> ‏זה לוג תפעולי רגיל, ‏לא פרוב, ‏ואינו רושם תוכן הודעה.

**`.env.example`** — ‏בסוף הקובץ:

```
# דגלי-מדידה של ה-webhook. כבויים כשהמשתנה חסר או אינו בדיוק "1".
# הקוד נשאר במקומו במלואו — ההפעלה היא שינוי משתנה סביבה בלבד (פקודת-המשימה §8ג).
DEBUG_WEBHOOK_RAW=
DEBUG_RETRY_PROBE=
```

**Verification** (‏מתוך ה-worktree, ‏עם שרת על 5273 ‏לפי מתכון §0):

```bash
GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh     # → GATE: PASS, 13/13
GATE_PORT=5273 ./dev/gate-webhook.sh                    # → GATE: PASS
GATE_PORT=5273 ./dev/gate-m2m-api.sh                    # → GATE: PASS
```

---

### Commit 4 — ‏תיעוד (approach: **none**)

**‏קבצים שמשתנים**: `docs/walkthrough.md`

‏פרק חדש בסוף, ‏בסגנון הפרקים הקיימים: ‏מה השתנה בכל קובץ, ‏פלט השער אחרי,
‏טבלת המוטציות שהורצו (M1-M5 ‏מ-§5) ‏עם התוצאה בפועל, ‏וסטיות מהבריף אם היו.
**‏בנוסף**: ‏השורות ב-`walkthrough.md:283-284` ‏שמתארות את `DEDUP_WINDOW_MS`
‏ו-`dedupCutoff` ‏כקיימים — ‏הוסף לידן שהן **‏מתוארכות לסלייс הקודם ‏ובוטלו כאן**
(‏אל תמחק היסטוריה; ‏משוך את הטענה בגוף המסמך).

---

## §5 — DoD verifiable

| # | ‏בדיקה | ‏איך | ‏הצפוי |
|---|---|---|---|
| 1 | typecheck | `npm run check` | `0 errors and 0 warnings` |
| 2 | ‏יוניט | `npm run test:unit` | ‏אפס כישלונות, **‏ו-`# pass` > 68** (‏הבסיס) |
| 3 | ‏יוניט ‏ב-UTC | `TZ=UTC npm run test:unit` | ‏זהה ל-2 — ‏אותו מספר, ‏אפס כישלונות |
| 4 | build | `fnm use 22 && npm run build` | exit 0 |
| 5 | **‏שער הסלייס** | `GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh` | `GATE: PASS`, ‏exit 0, **13 ‏שורות ‏וכולן ✓** |
| 6 | ‏אי-רגרסיה A | `GATE_PORT=5273 ./dev/gate-webhook.sh` | `GATE: PASS` (‏שורה 3: `rows(T) → 2`) |
| 7 | ‏אי-רגרסיה B | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | `GATE: PASS` |
| 8 | ‏ההיוריסטיקה נמחקה | `grep -rn 'DEDUP_WINDOW_MS\|dedupCutoff\|dedupTuple\|DEDUP_COLUMNS' src/` | **‏פלט ריק** |
| 9 | 🔴 **‏קוד המדידה לא נמחק** — **‏ארבעה greps ‏נפרדים** (‏אביגיל r1 ‏ממצא 5: `SIG\|PAYLOAD` ‏מאוחד ‏שורד ‏מחיקה של ‏אחד ‏מהם) | `grep -c 'WEBHOOK_RAW' 'src/routes/api/webhook/[provider]/+server.ts'` · `grep -c 'RETRYPROBE' 'src/routes/api/webhook/[provider]/+server.ts'` · `grep -c 'ZADARMA_PROBE_SIG' src/lib/server/providers/zadarma.ts` · `grep -c 'ZADARMA_PROBE_PAYLOAD' src/lib/server/providers/zadarma.ts` | **‏כל אחד מהארבעה ≥ 1**. ‏על ה-base: `1`, `3`, `1`, `1` |
| 10 | ‏הדגלים באמת שולטים | ‏השער סעיף 5 (‏אוטומטי), ‏ובנוסף ‏ידנית: ‏שרת על 5277 ‏עם `DEBUG_WEBHOOK_RAW=1` ‏ואז `grep -c WEBHOOK_RAW` ‏בלוג שלו | ‏גדול מאפס. ‏בלי הדגל — ‏אפס |
| 11 | ‏אין `switch` ‏על שם ספק ‏ב**‏קוד-מוצר** ‏של המסד | `grep -rn "'zadarma'\|\"zadarma\"" src/lib/server/db/ --include='*.ts' --exclude='*.test.ts'` | ‏פלט ריק — ‏המדיניות היא **‏מסלול**, ‏לא שם. 🔴 ‏שני הדגלים **‏חובה**: ‏בלעדיהם ה-grep ‏תופס 11 ‏שמות-ספק לגיטימיים ב-`mock.test.ts` ‏והתנאי אדום מובנה (‏אביגיל r1 ‏ממצא 1). ‏נמדד ריק על ה-base (‏עובדה 14) |
| 12 | ‏אין מיגרציה חדשה ‏ואין שינוי סכימה | `git diff --stat integration/run-dedup-by-provider -- migrations/` | ‏פלט ריק |
| 13 | **‏חיווט ה-bump ‏ב-D1** (‏לא רק בפונקציה הטהורה ‏ולא רק ב-MockDB), **‏והראיה שנשארת** ‏מהודעה שנפלה | `node dev/probe-bump.mjs` — ‏משורש הריפו | `PROBE_BUMP: rows=3 dates=000,001,002 dropped=yes`. ‏על ה-base: `rows=1 dates=000 dropped=no`. 🔴 `dropped=yes` ‏הוא מה שמפריד מימוש שמחזיר `null` ‏**‏בשקט** ‏ממימוש שמשאיר ראיה (‏אביגיל r2 ‏ממצא 8) |
| 14 | ‏אין יתומים אחרי הכול | `ss -ltnH "sport = :5273"` · `ss -ltnH "sport = :5275"` | ‏אחרי הכיבוי — ‏שניהם ריקים |

### ‏מוטציות — **‏חובה על אליעזר: ‏הרץ, ‏הדבק פלט, ‏ואז החזר**

> ‏מוטציה שלא הפילה את מה שנטען = ‏שורת-שער בלי כוח-אבחנה. ‏דווח על כך ב-§7.
> ‏אחרי כל מוטציה: `git diff` ‏חייב לחזור ריק לפני שממשיכים.

**‏הגוש המדויק של M1** — ‏מחליף את ה-callback ‏שבתוך `insertWithBump` ‏ב-`d1.ts`:

```ts
const stored = await insertWithBump(message.receive_date, async (rd) => {
    const mutSql =
        'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) ' +
        'SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (' +
        'SELECT 1 FROM messages WHERE provider = ? AND source = ? AND destination = ? ' +
        'AND message = ? AND receive_date >= ?)';
    const cutoff = new Date(Date.now() - 10 * 60 * 1000).toISOString();   // חלון M1 בלבד
    const res = await this.db.prepare(mutSql)
        .bind(message.message, message.source, message.destination, rd, provider,
              provider, message.source, message.destination, message.message, cutoff)
        .run();
    return res.meta.changes > 0;
});
```

| # | ‏המוטציה | ‏מה חייב ליפול | ‏מה חייב **‏להישאר ירוק** |
|---|---|---|---|
| **M1** | ‏החזר דדופ לזדרמה. 🔴 **‏החלף את *‏כל* ‏גוף ה-callback** ‏שבתוך `insertWithBump` — SQL **‏ו-10 ‏ה-binds ‏יחד**. ‏החלפת המחרוזת לבדה נותנת `Wrong number of parameter bindings` (‏המימוש החדש קושר 5, ‏זה דורש 10) ‏ומפילה גם את סעיף 6 (‏אביגיל r3 ‏ממצא 2). **‏אל תיגע ב-`insertWithBump` ‏עצמו** ‏ואל תשחזר את `DEDUP_COLUMNS`/`dedupCutoff` ‏שנמחקו. ‏הגוש המדויק: ‏מתחת לטבלה | **‏רק** ‏סעיף 1 ‏("‏שלוש מסירות → ‏שלוש שורות"‏) | ‏12 ‏השורות האחרות — ‏**‏ובמיוחד סעיף 6**. ‏למה הוא נשאר ירוק: `probe-bump.mjs` ‏שולח **‏טקסטים שונים** (`probe-0..3`) ⇒ ‏פרדיקט-התוכן מרשה ⇒ ‏רק ה-UNIQUE ‏חוסם ⇒ ‏הקידום מתגבר. ‏סעיף 1, ‏לעומתו, ‏שולח **‏אותו טקסט** ‏שלוש פעמים ⇒ ‏הפרדיקט חוסם ‏והקידום לא עוזר. ‏אם גם סעיף 6 ‏נפל — ‏פגעת ב-`insertWithBump` |
| **M2** | ‏הסר את `isDebugOn(env.DEBUG_RETRY_PROBE) &&` ‏(‏הפרוב תמיד פעיל) | 🔴 **‏שתי ‏שורות**: (‏א) "‏טקסט RETRYPROBE נשמר כרגיל"‏ ‏בסעיף 2, (‏ב) **‏"‏אין סמני-מדידה בלוג"‏ ‏בסעיף 3** — ‏הפוסט של סעיף 2 ‏רושם `RETRYPROBE_500` ‏ל-`$LOG` ‏בתוך חלון-הספירה, ‏ו-`RETRYPROBE_500` ‏נמצא ב-`PROBES`. ‏זו התנהגות **‏נכונה** ‏של השער: ‏סמן-מדידה שמופיע כברירת מחדל הוא בדיוק מה שסעיף 3 ‏אוסר (‏אביגיל r1 ‏ממצא 2) | ‏שורת RETRYPROBE של **‏סעיף 5** ‏(‏שם הדגל דלוק ממילא) ‏ו-10 ‏השורות האחרות |
| **M3** | ‏שבור את דדופ ימות: ‏ב-`insertMessages` ‏עטוף כל הודעה ב-`insertWithBump` (‏החלת מדיניות ה-webhook על המשיכה) | **‏רק** ‏"‏סנכרון שני לא מוסיף שורות"‏ | ‏"‏סנכרון ראשון הכניס שורות"‏ ‏נשארת ירוקה |
| **M4** | 🔴 **‏מחק את *‏כל* ‏קוד המדידה**: ‏גוש `WEBHOOK_RAW` ‏וגוש `RETRYPROBE` ‏מה-route, **‏ובנוסף** ‏שני הפרובים ‏מ-`zadarma.ts` | **‏ארבע ‏השורות של סעיף 5** | ‏סעיפים 1-4 ‏ו-6 ‏נשארים ירוקים ⇒ ‏זו ההוכחה שסעיף 3 ‏לבדו **‏מתגמל מחיקה**, ‏ושסעיף 5 ‏סוגר את זה |
| **M4ב** | ‏מחק **‏רק** ‏את שני הגושים ב-route (‏בלי לגעת ב-`zadarma.ts`) | **‏שתי** ‏שורות סעיף 5: `WEBHOOK_RAW` ‏ו-`RETRYPROBE` | ‏שתי שורות הפרובים של זדרמה ‏נשארות ירוקות — ‏הן חיות בקובץ אחר (‏אביגיל r1 ‏ממצא 3). ‏שתי המוטציות יחד מראות ‏שהכיסוי **‏מפוצל לפי קובץ** ‏ולא גורף |
| **M5** | ‏הסר את ה-`try/catch` ‏מסביב לגוף ה-POST | **‏רק** ‏"‏כתיבת D1 ‏שנכשלת → 200"‏ | ‏שאר סעיף 2 |
| **M6** | 🔴 **‏ותר על ה-bump ‏ב-`d1.ts` ‏בלבד**: ‏החלף את `insertWithBump(...)` ‏ב-`INSERT OR IGNORE … VALUES` ‏יחיד, ‏בלי לגעת ב-`dedup.ts` ‏וב-`mock.ts` | **‏רק** ‏סעיף 6 (`rows=1 dates=000`) | ‏כל 12 ‏השורות האחרות, ‏כל תנאי ה-DoD **‏חוץ מ-5 ‏ומ-13** (5 ‏נופל כי סעיף 6 ‏הוא שורה בתוך השער ⇒ `GATE: FAIL`), ‏ושני שערי אי-הרגרסיה. 🔴 ‏זו בדיוק הסיבה שסעיף 6 ‏נוסף: **‏לפני שהוא היה, ‏המוטציה הזאת עברה הכול בירוק** (‏אביגיל r1 ‏ממצא 4) |

---

## §6 — Risks + mitigations

| # | ‏סיכון | ‏מקור | ‏מיטיגציה |
|---|---|---|---|
| 1 | `node --test` ‏נשבר כי מודול שנטען בטסט מייבא **‏ערכית** ‏מ-`$lib/*` (‏ה-alias ‏אינו קיים שם) | ‏מוסכמת הריפו (`mock.ts:3` — "‏← ‏סיומת חובה"‏); ‏נמדד ‏ע"י אביגיל: `ERR_MODULE_NOT_FOUND` | `dedup.ts` ‏מייבא **‏רק** `import type`; ‏יבוא יחסי עם `.ts`. ⛔ **‏לא** ‏בגלל pino: ‏אביגיל מדדה ש-`logger.ts` ‏נטען מצוין ב-node. ‏ש-`mock.ts` ‏לא מייבא logger ‏זו בחירה (‏טסטים בלי רעש), ‏לא אילוץ |
| 2 | ‏פרסינג תלוי-TZ ‏של הפורמט הערום של ימות ‏(‏סטייה של 3 ‏שעות בין המכונה לייצור) | ‏הסלייс הקודם, ‏עובדה 8 ‏שם | `bumpReceiveDate` ‏מקדם **‏רק** ISO-Z ‏ומחזיר כל דבר אחר כמות שהוא + ‏טסט 3 + DoD 3 (`TZ=UTC`) |
| 3 | ‏קידום-חותמת דולף למסלול המשיכה ⇒ ‏כל משיכה מוסיפה 53 ‏שורות | ‏הצעה טבעית של "‏עקביות"‏ | `insertMessages` **‏לא נגע**, ‏עם הערה מפורשת + ‏מוטציה M3 |
| 4 | ‏אליעזר "‏מנקה"‏ ‏את קוד המדידה ‏במקום לעטוף | ‏אינסטינקט refactor | §3.1, DoD 9, ‏סעיף 5 ‏של השער, ‏ומוטציה M4 — ‏ארבע שכבות |
| 5 | ‏ה-catch ‏החדש בולע גם את ה-500 ‏המכוון של RETRYPROBE | ‏סדר הקוד | ‏הפרוב יושב **‏לפני** ‏ה-`try` — §4 Commit 3, ‏ומוטציה M2 מאמתת |
| 6 | ‏ה-catch ‏החדש מסתיר תקלה אמיתית ⇒ ‏מוניטורינג עיוור | ‏החלטת "‏אף פעם 500"‏ | ‏הלוג `WEBHOOK_SAVE_FAILED` ‏ברמת `error` ‏עם **‏הגוף המלא**, ‏ובלי תלות בדגל |
| 7 | ‏השער משאיר שרת-דיבאג יתום על 5275 | ‏שרת שהשער מרים בעצמו | ‏השער הורג רק PIDs ‏מ-`ss` ‏של אותו פורט ‏ומדפיס ⚠ ‏אם נשאר; DoD 13. ‏אם קרה — `xargs -r kill < /tmp/gate-dbg.pids` |
| 8 | ‏לוג ישן ב-`/tmp/gate-dev.log` ‏מרעיל את סעיף 3 | ‏מלכודת 3 | ‏השער סופר רק ‏מחלון-השורות של הריצה + ‏מתכון ההרמה עושה `: > /tmp/gate-dev.log` |
| 9 | ‏השער מודד שרת זר ‏(`$PORT`=4213) | ‏מלכודת 1 | `GATE_PORT` ‏בלבד; ‏השער נופל ב-`GATE: ERROR` ‏אם אין שרת על הפורט |
| 10 | `wrangler d1 migrations apply` ‏אחרי `DROP TABLE` ‏מדפיס הצלחה ‏ולא מקים כלום | ‏מלכודת 2, ‏עובדה 5 | ‏השער משחזר ב-`execute --file`. ‏אם ‏הריצה נקטעה בין ה-DROP ‏לשחזור — ‏הרץ ידנית ‏את אותה פקודה |
| 11 | ‏שורת-שער שאי אפשר להפיל ‏(‏פרדיקט חמישייה מיותר) | ‏עובדות 1-3 | ‏אסור מפורשות ב-§4 Commit 2 + ‏הערה בקוד |
| 12 | `.env` ‏הוא symlink ‏— ‏עריכה בטעות משנה אישורים אמיתיים | §0 | ‏רק `.env.example` ‏נערך. `.env` **‏לקריאה בלבד** |
| 13 | 🔴 `dev/probe-bump.mjs` ‏מייבא את `d1.ts` ‏ב-node ‏נקי ⇒ **‏כל יבוא יחסי חסר-סיומת ב-`d1.ts` ‏מפיל את סעיף 6 ‏לצמיתות**, ‏ו-`npm run check` ‏לא ירמז דבר | ‏עובדות 15-16 (‏אביגיל r2 ‏ממצא 1). ‏זה **‏לא** pino — ‏זה פתרון-הספציפייר | `from '../logger.ts'` **‏עם סיומת**, ‏מסומן ב-§4 Commit 2 ‏כחריגה מודעת. ‏אבחון אם סעיף 6 ‏מחזיר `ERR`: `node dev/probe-bump.mjs` ‏**‏בלי** `2>/dev/null` — ‏השגיאה המלאה תופיע. ‏אבחון אם הוא מחזיר `dropped=no` ‏בעוד `rows`/`dates` ‏נכונים: ‏הסמן `WEBHOOK_INSERT_DROPPED` ‏לא הודפס — ‏הסקריפט לוכד `log`/`error`/`warn`, ‏אז ודא שהמחרוזת יושבת ב**‏ארגומנט ההודעה** ‏של הקריאה |
| 14 | `probe-bump.mjs` ‏רץ מול D1 **‏בזיכרון**, ‏לא מול `.wrangler/state` | ‏עיצוב | ‏זו התכונה, ‏לא הבאג: ‏הוא דטרמיניסטי ‏ואינו נוגע בנתונים של השער. **‏הרץ אותו משורש הריפו** — ‏הוא צריך `node_modules` (‏הרצה מ-`/tmp` ‏נופלת ב-`ERR_MODULE_NOT_FOUND`, ‏נמדד) |
| 15 | `miniflare` ‏**‏אינו תלות מוצהרת** — ‏הוא נפתר כתלות-משנה ‏מורמת של `wrangler ^4.72.0` (4.20260310.0) | ‏אביגיל r2 ‏ממצא 4 | ‏מודע ‏ולא הוצהר. ⛔ **‏משיכת נימוק (‏אביגיל r3 ‏ממצא 7)**: r3 ‏נימק ב"‏עותק שני ‏שה-API ‏שלו יתפצל"‏ — ‏וזה **‏תירוץ**. `probe-bump.mjs` ‏הוא **‏תהליך נפרד** ‏שבונה `new Miniflare()` ‏משלו ‏ולעולם אינו מקבל ‏או מוסר אובייקט D1 ‏מ-`wrangler` ⇒ **‏אין משטח משותף שיכול להתפצל**. ‏הנימוק האמיתי: `package-lock.json` ‏מקומט, ‏ולכן `npm install` ‏משחזר את אותה פריסה מורמת ‏דטרמיניסטית, ‏וההצהרה לא הייתה קונה דבר. ‏אם `import { Miniflare }` ‏נופל אחרי עדכון תלויות — ‏זה **§7**, ‏ומקורו כאן |
| 16 | **‏הרצת השער מוחקת לצמיתות שורות זדרמה ב-D1 ‏המקומי** (`DROP TABLE` ‏בסעיף 2; ‏סעיף 4 ‏משחזר רק ימות) | ‏אביגיל r2 ‏ממצא 7 | ‏ב-worktree ‏חדש ה-D1 ‏ריק ⇒ ‏לא-מזיק. ‏מהצ'קאאוט הראשי — ‏אזהרה ב-§0. **‏אל תריץ את השער על סביבה שנתוני הזדרמה שלה חשובים** |

---

## §7 — Escalation triggers

‏עצור ושאל את מרדכי אם:

- ‏מוטציה מ-§5 ‏**‏לא הפילה** ‏את מה שנטען, ‏או הפילה יותר משורה אחת ‏שלא כמתואר.
- ‏השער דורש שינוי כדי לעבור — ‏**‏אל תשנה שער**, ‏דווח.
- ‏מתברר שדרוש שינוי סכימה ‏(‏מיגרציה) ‏כדי לעמוד ב-DoD — ‏זה **‏תנאי-עצירה** ‏של
  ‏פקודת-המשימה §6.1.
- ‏מתברר שצריך לגעת בייצור כדי לאמת — ‏תנאי-עצירה §6.2.
- ‏אתה רוצה לסטות מ-testing strategy ‏של קומיט ‏(tdd ‏במקום integration ‏או להפך).
- ‏אתה שוקל למחוק שורת קוד מדידה ‏מכל סיבה שהיא.
- `gate-m2m-api.sh` ‏או `gate-webhook.sh` ‏נשברו בשורה שאינה שורה 3 ‏של השני.

---

## §8 — Complexity score + verifier tier

| ‏פרמטר | ‏ניקוד |
|---|---|
| Refactor ‏של קוד קיים | +1 |
| ‏האזור החזיר bug ‏בייצור ‏בסלייс האחרון (‏שש הודעות שנבלעו) | +2 |
| Test coverage <70% ‏באזור (`d1.ts` ‏בלי טסטי-יחידה) | +1 |
| TDD ‏מלא בשני הקומיטים הראשונים | -1 |
| Pure logic ‏ברוב הלוגיקה החדשה | ‏(‏נספג ב--1 ‏שלמעלה) |
| Deploy ‏לפרודקשן מיד | 0 — ‏מפורשות מחוץ ל-scope |
| ‏ספרייה חיצונית / streaming / protocol / state machine | 0 |

**Score: 4 / 10** → **`calev`** (light). ‏אין verifier-phase באמצע: ‏השער מכסה
‏את כל שלושת מסלולי-הריצה, ‏והמוטציות M1-M5 ‏הן כיסוי-האבחנה.

---

## §9 — ‏שאלות פתוחות

| # | ‏שאלה | ‏ברירת מחדל (‏מוכרעת) | ‏חוסם? |
|---|---|---|---|
| 1 | ‏פקודת-המשימה §8ב ‏מגדירה את מפתח ימות כ-**‏חמישייה**; ‏האילוץ בסכימה הוא **‏שלישייה** ‏שמכילה אותה (‏עובדות 1-3). ‏להתאים את הסכימה? | ❌ **‏לא.** ‏שינוי `UNIQUE` ‏ברמת-טבלה ב-SQLite ‏מחייב בניית-טבלה-מחדש — ‏שינוי **‏לא אדיטיבי**, ‏שהוא גם מחוץ ל-scope (§2 ‏של פקודת-המשימה: "‏שינוי סכימת D1 ‏מעבר לאילוץ"‏) ‏וגם תנאי-עצירה (§6.1). ‏המחיר: ‏שתי הודעות **‏שונות** ‏מאותו שולח ‏באותה שנייה ‏עדיין ייבלעו במסלול ימות. ‏נמדד: **‏אפס מקרים** ‏ב-53 ‏שורות אמיתיות (‏עובדה 3), ‏וימות מאחדת SMS ‏מרובה-מקטעים ‏לשורה אחת (`max(length)=103`). **‏מתועד ב-`docs/decisions/InboxSMS.md` ‏ע"י מרדכי** (‏לא קומיט של אליעזר — ‏decisions ‏הן תוצר של המתכנן), ‏ומוצג למשתמשת בדיווח | ❌ |
| 2 | ‏תחת איזה דגל יושבים `ZADARMA_PROBE_SIG`/`ZADARMA_PROBE_PAYLOAD`? | **`DEBUG_WEBHOOK_RAW`.** ‏פקודת-המשימה §8ג ‏מונה שני דגלים בדיוק; ‏דגל שלישי הוא המצאה. ‏שניהם רושמים ‏גוף/‏חתימה של אותה בקשה | ❌ |
| 3 | ‏האם המדיניות צריכה להיות `switch (provider)` ‏במקום ‏לפי מסלול? | **‏לפי מסלול.** ‏עובדה 11: ‏בקוד-מוצר `insertMessage` ‏נקרא רק מה-webhook ‏ו-`insertMessages` ‏רק מהמשיכה. `switch` ‏על שם ספק ‏עם ענף אחד לכל ספק ‏הוא ענף שאי אפשר להפיל. DoD 11 ‏אוכף. **‏הסתייגות (‏עובדה 12)**: ‏זדרמה **‏כבר** ‏רשומה על מסלול המשיכה ‏דרך `getProviders()`, ‏עקרה רק בגלל `fetchMessages(): return []`. ‏כלומר ההנחה "‏ספק push ‏חדש יהיה תוספת מפורשת"‏ **‏אינה** ‏נכונה מבנית — ‏והדבר מוצהר בהערת `dedup.ts` | ❌ |
| 4 | ‏כמה ניסיונות ב-`insertWithBump`? | **3** (`MAX_INSERT_ATTEMPTS`). ‏חסום, ‏דטרמיניסטי, ‏ומכוסה בטסט 8. ‏מעבר לכך — ‏לוג `error` (`WEBHOOK_INSERT_DROPPED`) ‏עם ההודעה, ‏שהוא הראיה שנשארת. **‏הראיה הזאת נאכפת**: ‏סעיף 6 ‏דורש `dropped=yes`, ‏אחרת מימוש שמחזיר `null` ‏בשקט עובר (‏אביגיל r2 ‏ממצא 8) | ❌ |
| 5 | ‏להחזיר 200 ‏או 5xx ‏על תקלה פנימית? | **200.** ‏פקודת-המשימה §8ב: "‏אף פעם 500"‏. ‏לזדרמה אין retry ‏ולכן 5xx ‏אינו קונה כלום, ‏והלוג ברמת `error` ‏משמר את הראיה | ❌ |

---

## ‏סטיות מהתכנון (‏מתעדכן ע"י executor ‏תוך כדי)

> ‏ה-executor מתעד פה כל סטייה מה-brief ‏ולמה.

- ...
