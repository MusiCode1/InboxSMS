# ‏סלייס `utc-timestamps` — ‏בריף

> **‏תאריך**: 2026-08-23 · **‏גרסה**: r1 — ⏳ **‏ממתין לאביגיל**
> **‏סוג מסמך**: ‏בריף ביצועי לסלייס — ‏לא תוכנית טרום-בריף
> **‏אימות אביגיל**: ‏לא מאומת (‏דוח יגיע ל-`reports/InboxSMS/utc-timestamps-avigail.md`)
> **Dispatch**: **‏אסור** ‏עד `אימות אביגיל = READY`.
> **Complexity**: 4/10 (verifier: light — `calev`, ‏עם בדיקת-שלב אחרי קומיט 3)
> **‏תלויות (`depends_on`)**: `[]`
> **Base**: **‏קצה** ‏הענף `integration/run-utc-timestamps` — ‏השתמש בשם הענף, ‏לא ב-hash
> (‏בזמן הכתיבה: `181985c`. ‏השער ‏והפרוב מקומטים בו; ‏ה-hash ‏זז בכל תיקון-בריף.)
> **‏פקודת-המשימה**: `plans/missions/utc-timestamps.md` — ‏קרא אותה, ‏היא הגבולות.
> **‏דוחות**: `/home/user/Projects/brief-driven-slices/main/reports/InboxSMS/`

---

## §0 — Pre-flight

### ‏תלויות

‏אין. `depends_on: []`. ‏הסלייס בנוי ישירות על ענף-ההרצה, ‏שכולל את
`m2m-api-on-d1`, `d1-migration-dedup` ‏ו-`dedup-by-provider` (‏מוזג ב-`813ce38`).

### Worktree — ‏שלושה צעדים, ‏והשלישי אינו אופציונלי

```bash
cd /home/user/Projects/InboxSMS
git worktree add .worktrees/utc-timestamps -b slice/utc-timestamps integration/run-utc-timestamps
cd .worktrees/utc-timestamps

# 1. .env אינו ב-git ⇒ אינו קיים ב-worktree חדש. השער לא יעבוד בלעדיו.
ln -s ../../.env .env

# 2. node_modules — חובה Node 22 (`.npmrc` מכיל engine-strict=true)
eval "$(fnm env --shell bash)"; fnm use 22
npm install         # fallback מותר: ln -s ../../node_modules node_modules (תעד כסטייה)

# 3. 🔴 העתקת מצב ה-D1 המקומי — חובה. ראה האזהרה מיד למטה.
mkdir -p .wrangler && cp -r ../../.wrangler/state .wrangler/state
npx wrangler d1 execute sms-inbox-db --local \
  --command="SELECT provider,count(*) n, sum(receive_date LIKE '____-__-__ __:__:__') bare FROM messages GROUP BY provider"
# צפוי (נמדד): yemot n=53 bare=53 · zadarma bare=0
```

> 🔴 **‏למה צעד 3 ‏אינו אופציונלי.** `.wrangler/state` ‏הוא **‏פר-worktree** ‏ומתחיל **‏ריק**.
> ‏סעיפים 2 ‏ו-3 ‏של השער בודקים את **‏תוכן ה-D1**; ‏על DB ‏ריק סעיף 1 (‏סנכרון) ‏כותב שורות
> ‏**‏חדשות** ‏דרך מסלול-הכתיבה, ‏ולכן מימוש **‏בלי מיגרציה בכלל** ‏היה עובר אותם. ‏זה בדיוק
> ‏הכשל שפקודת-המשימה §3.2 ‏מזהירה ממנו, ‏והשער לבדו לא היה תופס אותו.
> **‏סעיף 0 ‏של השער נוסף כדי לכפות את הצעד הזה** — ‏הוא נופל אם אין ≥53 ‏שורות ימות.
>
> ⚠️ `.env` **‏מכיל אישורים אמיתיים של המשתמשת**. ‏אל תדפיס את תוכנו, ‏אל תעתיק ממנו
> ‏ערכים לקוד/‏לוגים/‏דוחות, **‏ואל תערוך אותו** — ‏הוא symlink ‏לקובץ האמיתי.
>
> ✅ ‏בניגוד ל-`gate-dedup.sh`, **`gate-utc.sh` ‏אינו עושה `DROP TABLE`.** ‏הוא מסנכרן
> ‏ומוסיף שורת-זדרמה אחת בכל הרצה. ‏העותק שלך גדל בשורה בכל הרצה — ‏זה תקין
> ‏(‏סעיף 4 ‏משווה לפני/‏אחרי **‏בתוך** ‏אותה הרצה, ‏לא לערך מוחלט).

### ‏גרסת Node

‏ברירת המחדל במכונה: **Node 25.9.0**. `npm run build` (adapter-cloudflare) ‏נופל תחתיה.

```bash
eval "$(fnm env --shell bash)"; fnm use 22    # → v22.23.2
```

`npm run check`, `node --test`, `dev/probe-utc-migration.mjs` ‏ושורות 6-7 ‏של השער
‏עובדים בשתי הגרסאות (‏נמדד — ‏עובדה 12); `npm run build` ‏דורש 22.

### ‏איך להריץ

| ‏מה | ‏פקודה | ‏הערות |
|---|---|---|
| ‏שרת פיתוח | ‏ראה **‏מתכון ההרמה** ‏למטה | **‏מתוך ה-worktree**. ‏לא 5173 — ‏תפוס |
| ‏שער הסלייס | `GATE_PORT=5273 ./dev/gate-utc.sh` | 11 ‏שורות. ‏בסיס: 6 ‏אדומות |
| ‏פרוב המיגרציה | `node dev/probe-utc-migration.mjs` | ‏רץ גם לבדו. ‏סעיף 7 ‏קורא לו |
| ‏שער ‏אי-רגרסיה A | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | ‏חייב להישאר PASS |
| ‏שער ‏אי-רגרסיה B | `GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh` | ⚠️ **‏עושה `DROP TABLE`** — ‏ראה סיכון 8 |
| typecheck | `npm run check` | ‏בסיס: **0 errors, 0 warnings** |
| ‏יוניט | `npm run test:unit` · `TZ=UTC npm run test:unit` | ‏בסיס: **92 pass, 0 fail** ‏בשתיהן |
| build | `fnm use 22 && npm run build` | ‏בסיס: `✓ built`, exit 0 |
| ‏שאילתת D1 | `npx wrangler d1 execute sms-inbox-db --local --command="…"` | **‏רק `--local`** |

### ‏פורטים ותהליכים — ‏גבול קשיח

| ‏פורט | ‏מי | ‏מה מותר |
|---|---|---|
| 4000 | ‏תהליך של סוכן אחר | **‏לא לגעת. ‏לא להרוג. ‏לא לתפוס.** |
| 4221 | ‏הערך של `$PORT` ‏בסביבה ‏בזמן הכתיבה | ‏לא לגעת |
| 5173 | `vite dev` ‏של המשתמשת | ‏לא להרוג. ‏אל תשתמש בו |
| **5273** | ‏שלך — ‏השרת הראשי | ‏השקה והריגה של ה-PID ‏שלך בלבד |
| 5274 / 5277+ | ‏גיבוי — ‏שלך | ‏אם 5273 ‏תפוס |

#### 🔴 ‏הרמה וכיבוי של שרת — ‏המתכון הזה, ‏לא `$!`

`npx vite dev` ‏מריץ **‏שני** ‏תהליכים; `kill $!` ‏הורג את העטיפה ‏והילד ממשיך להחזיק
‏את הפורט.

```bash
P=5273
ss -ltnH "sport = :$P" | grep -q . && echo "$P תפוס — עבור ל-5274/5277+. אל תהרוג תהליך זר."
eval "$(fnm env --shell bash)"; fnm use 22
: > /tmp/utc-dev.log
NODE_OPTIONS=--dns-result-order=ipv4first npx vite dev --port $P --strictPort >> /tmp/utc-dev.log 2>&1 &
for i in $(seq 1 40); do ss -ltnH "sport = :$P" | grep -q . && break; sleep 1; done
ss -ltnpH "sport = :$P" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u > /tmp/vite-$P.pids
until [ "$(curl -s -o /dev/null -w '%{http_code}' -m 10 "http://localhost:$P/")" = 200 ]; do sleep 1; done
echo "root=200"

# --- כיבוי ---
xargs -r kill < /tmp/vite-$P.pids; sleep 3
ss -ltnH "sport = :$P" | grep -q . && echo "עדיין תפוס" || echo "פורט $P שוחרר"
```

‏**‏מדידת מרדכי על ה-base**: `pid 3002108` · `root=200`.
‏המתנה **‏פעילה**, ‏לא `sleep` ‏קבוע.

> ⚠️ ‏אל תאמת "‏אפס יתומים"‏ ב-`pgrep -f 'vite dev --port 5273'` — ‏הוא מתאים את
> ‏שורת-הפקודה של ה-`pgrep` ‏עצמו. ‏אימות אמיתי: `ss -ltnH "sport = :$P"` ‏ריק.
> ❌ **`pkill` / `killall` ‏אסורים לחלוטין.**

### 🔴 ‏מלכודות שכבר נשרפו — ‏אל תיפול בהן שוב

1. **`GATE_PORT`, ‏לא `PORT`.** `$PORT` ‏בסביבה מצביע לשרת זר.
2. **`wrangler d1 migrations apply` ‏מדלג אחרי `DROP TABLE`** — ‏פנקס המיגרציות אינו
   ‏מתאפס, ‏והוא מדפיס `✅ No migrations to apply!` ‏על DB ‏בלי טבלה.
   ‏להרצה ידנית: `d1 execute --file=migrations/<file>.sql`. ‏ראה **‏עובדה 9**.
3. **`chk` ‏נכשל על `ERR`** ‏בכל צד. ‏אל תחזיר השוואה שיכולה לעבור על שגיאה.
   ‏באותה משפחה: `grep -c … || echo 0` ‏מחזיר `"0\n0"` ‏בדיוק במצב-ההצלחה.
4. **‏שורה שמשווה `ORDER BY … LIMIT 1` ‏מול `max()`** ‏על אותה עמודה היא אותה השוואה
   ‏לקסיקוגרפית ‏ולכן עוברת תמיד. ‏הייתה בשער הזה, ‏הוחלפה (‏פקודת-המשימה §8ב).
5. **`GLOB` ‏עם 14 ‏מחלקות-תווים נכשל ב-D1**: `LIKE or GLOB pattern too complex:
   SQLITE_ERROR`. ‏עם 8 ‏הוא עובד. **‏השתמש ב-`LIKE '____-__-__ __:__:__'`** — ‏נמדד
   ‏(‏עובדה 8), ‏מחזיר בדיוק 53.

### ‏אילוצים בלתי-ניתנים למשא-ומתן

> ‏פריטים **1-3** ‏הם ‏פקודת-המשימה §3 ‏כלשונם. ‏פריט **4** ‏נגזר מ-§6.1 (‏תנאי-עצירה).
> ‏פריט **5** ‏הוא לקח מסלייס קודם ‏ואינו בפקודת-המשימה.

1. **‏אין `--remote`.** ‏אף פקודת `wrangler` ‏שנוגעת בייצור. ‏הרצת המיגרציה בייצור
   ‏היא **‏פעולת המשתמשת**, ‏לא שלך ‏ולא של כלב.
2. **`receive_date` ‏הוא חלק ממפתח הדדופ** (`UNIQUE(source, receive_date, provider)`).
   ‏מיגרציה שלא ממירה את השורות הקיימות ⇒ ‏המשיכה הבאה מייצרת 53 ‏כפילויות.
   **‏נמדד** — ‏עובדה 5. ‏זו נקודת-הכשל המסוכנת ביותר בסלייס.
3. **‏המרה סמנטית, ‏לא טקסטואלית.** DST ‏חייב להיות מטופל. **25 ‏מתוך 53** ‏השורות
   ‏הן חורף (+2) ‏ו-28 ‏קיץ (+3) — ‏עובדה 3. ‏קבוע `-3 hours` ‏שוגה ב-25 ‏שורות.
4. **‏אל תשנה את `migrations/0001_create_messages.sql`** ‏ואל תיגע בסכימה. ‏הסלייс
   ‏מוסיף `0002` ‏בלבד.
5. **‏אל תיגע ב-`src/lib/pure/zadarma-signature.ts`** — ‏הנתיב הנחתם כולל `/v1`.
6. **‏אל תשנה את `dev/gate-utc.sh` ‏ואת `dev/probe-utc-migration.mjs`.** ‏הם ה-base
   ‏שאתה נמדד מולו. ‏אם אתה משוכנע ששורה בהם שגויה — ‏זה **‏טריגר-עצירה** (§7),
   ‏לא הזמנה לערוך.

### Reading list

**must-read** (‏לפני שמתחילים):
`plans/missions/utc-timestamps.md` · `dev/gate-utc.sh` · `dev/probe-utc-migration.mjs` ·
`src/lib/pure/datetime.ts` ‏(‏כולל הערת-הפתיחה — ‏חוזה "‏מודול טהור") ·
`src/lib/pure/datetime.test.ts` · `src/lib/server/providers/yemot.ts` ·
`src/lib/components/Message.svelte` · `migrations/0001_create_messages.sql`

**reference** (‏בזמן עבודה):
`src/lib/pure/messageFilters.ts` · `src/lib/server/db/{d1,dedup,mock}.ts` ·
`src/lib/server/sms-service.ts` · `docs/decisions/InboxSMS.md` ‏(‏הקובץ הקנוני;
`docs/decisions/inboxsms.md` ‏באות קטנה הוא קובץ ישן — ‏הבדל-רישיות ידוע)

### ‏מקורות חיצוניים — ‏עיגון ‏ומסקנות מחייבות-עיצוב

**‏אין תלות חדשה ‏ואין ספרייה חדשה.** ‏שתי התלויות החיצוניות של הסלייס נבדקו
‏**‏במדידה** ‏ולא בקריאת תיעוד:

| ‏טענה | ‏המדידה |
|---|---|
| ‏ימות מחזירה `receive_date` ‏**‏ערום**, ‏בשעון ישראל, ‏בלי אזור-זמן | 53/53 ‏השורות ב-D1 ‏תואמות `YYYY-MM-DD HH:MM:SS` ‏בדיוק (‏עובדה 2). ‏גם `api-doc` ‏של call2all ‏מתאר `server_date` ‏כך, ‏וההערה ב-`datetime.ts:6-8` ‏מתעדת זאת מאז |
| **workerd — ‏זמן-הריצה האמיתי של Cloudflare — ‏תומך ב-`Intl` ‏עם `Asia/Jerusalem` ‏מלא** | ‏עובדה 6. **‏זו הנחת-היסוד של כל המימוש בצד-האפליקציה** ‏ולכן נמדדה במפורש ‏מול workerd, ‏לא רק ב-node |
| ‏חוק שעון-הקיץ בישראל (‏מאז 2013): ‏מתחיל **‏בשישי שלפני יום ראשון האחרון במרץ**, ‏מסתיים **‏ביום ראשון האחרון באוקטובר** | ‏אומת **‏מול `Intl` ‏ולא מול טקסט-חוק**: ‏ביטוי ה-SQL ‏של המיגרציה הושווה ל-`parseServerDate` ‏על **9,248** ‏חותמות — ‏אפס פערים (‏עובדה 7) |

> ⚠️ **‏מה שלא נבדק**: ‏טבלת IANA **‏היסטורית** (‏לפני 2013 ‏החוק בישראל היה אחר).
> ‏הנתונים מתחילים ב-2025-05-26, ‏ולכן זה אינו נוגע לסלייс — ‏אבל הוא מתועד
> ‏כמגבלה בפקודת-המשימה §8ג ‏ובסיכון 6.

---

## §0.5 — ‏עובדות מעוגנות

> ‏כל שורה כאן ‏הורצה במכונה הזאת ב-2026-08-23 ‏על קצה ענף-ההרצה ‏ע"י מרדכי.
> **‏מה שאין כאן — ‏אינו עובדה, ‏גם אם הוא נשמע סביר.**

| # | ‏טענה | ‏הפקודה | ‏הפלט |
|---|---|---|---|
| 1 | **‏שני פורמטים ב-D1 ‏המקומי** | `SELECT provider,count(*) n,min(receive_date) mn,max(receive_date) mx FROM messages GROUP BY provider` | `yemot n=53 mn='2025-05-26 13:57:26' mx='2026-08-16 13:10:02'` · `zadarma n=2 mn='2026-08-23T00:55:41.543Z'` |
| 2 | **‏כל 53 ‏שורות ימות ערומות** — ‏אפס חריגים | ‏שליפת כל 53 ‏החותמות ‏והתאמה ל-`^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$` | `non-bare-format: []` |
| 3 | 🔴 **DST ‏אינו תיאורטי: 25 ‏חורף מול 28 ‏קיץ** | ‏חישוב ההיסט של כל 53 ‏החותמות מול `parseServerDate` | `plus2(חורף)=25  plus3(קיץ)=28`. ‏חודשים: `2025-11`×4, `2025-12`×7, `2026-01`×5, `2026-02`×2, ‏וחלק מ-`2026-03` |
| 4 | 🔴 **‏אין אף שורה ביום-מעבר** ⇒ ‏הנתונים האמיתיים **‏אינם** ‏מכסים את הגבול | ‏אותה שליפה, ‏סינון ל-`2025-10` ‏ו-`2026-03` | ‏הקרוב ביותר: `2025-10-21` (‏המעבר: 26/10) ‏ו-`2026-03-19` (‏המעבר: 27/03). ‏**‏זו הסיבה ל-`dev/probe-utc-migration.mjs`** |
| 5 | 🔴 **‏דילוג על המיגרציה = 53 ‏כפילויות. ‏נמדד, ‏לא משוער** | ‏על **‏עותק** ‏של ה-D1: `INSERT OR IGNORE … SELECT <המרה> FROM messages WHERE receive_date LIKE '____-__-__ __:__:__'` | `[{'provider':'yemot','n':106}, {'provider':'zadarma','n':3}]` — **53 → 106** |
| 6 | 🔴 **`Intl` ‏עם `Asia/Jerusalem` ‏עובד ב-workerd** (‏לא רק ב-node) | miniflare ‏עם `compatibilityDate: 2026-03-13` ‏ו-`nodejs_compat`, ‏חישוב ההיסט בתוך ה-Worker | `{"summer":3,"winter":2,"disp":"16.8.2026, 13:10:02"}` |
| 7 | 🔴 **‏ביטוי ה-SQL ‏של המיגרציה ≡ `parseServerDate`, ‏על 9,248 ‏חותמות** ‏(‏כולל שעה-שעה סביב כל מעבר, 2020-2035) | ‏סריקה בנתחים של 400 ‏מול D1 ‏מקומי | `total: 9248 mismatches: 0` |
| 7ב | ‏**‏עם גבולות 02:00/02:00 ‏היו 32 ‏פערים** — ‏שתי השעות הפתולוגיות בכל שנה (‏השעה שאינה קיימת באביב, ‏והשעה הכפולה בסתיו) | ‏אותה סריקה עם `02:00` ‏בשני הצדדים | `mismatches: 32`, ‏למשל `L=2026-03-27 02:30:00 SQL=…23:30Z JS=…00:30Z`. ‏**‏הגבולות 03:00/01:00 ‏נבחרו בדיוק כדי לאפס את זה** — ‏ראה סיכון 5 |
| 8 | 🔴 **`GLOB` ‏עם 14 ‏מחלקות-תווים נכשל ב-D1** | `SELECT sum(receive_date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9] [0-9][0-9]:[0-9][0-9]:[0-9][0-9]') …` | `{"error":{"text":"LIKE or GLOB pattern too complex: SQLITE_ERROR"}}`. ‏לעומת זאת `LIKE '____-__-__ __:__:__'` → **53** ‏ו-`substr(receive_date,11,1)=' '` → **53** |
| 9 | ‏פנקס המיגרציות המקומי מכיל **‏רק** ‏את 0001 | `SELECT * FROM d1_migrations` | `id 1, name '0001_create_messages.sql', applied_at '2026-08-20 13:38:18'` |
| 10 | 🔴 **‏התצוגה תישבר מחוץ לישראל אחרי ההמרה** — ‏רגרסיה שהסלייс **‏מייצר** ‏אם לא נוגעים ב-`Message.svelte` | `TZ=<zone> node -e 'new Date("2026-08-16T10:10:02.000Z").toLocaleString("he-IL")'` | `Asia/Jerusalem 13:10:02` · **`Europe/Berlin 12:10:02`** · **`America/New_York 6:10:02`** · **`UTC 10:10:02`** (‏ה-SSR ‏של Cloudflare). ‏עם `formatServerDate` — `13:10:02` ‏בכולן |
| 11 | `formatServerDate` **‏אינה בשימוש במוצר** ‏— ‏רק בטסטים ‏ובשורה 6 ‏של השער | `grep -rn 'formatServerDate' src` | ‏הגדרה ב-`datetime.ts:69`, ‏שימוש ב-`datetime.test.ts` ‏בלבד. `Message.svelte:32` ‏קורא `new Date(message.receive_date).toLocaleString()` |
| 12 | `require`/`import` ‏של `.ts` ‏עובד בשתי גרסאות node | `node -e '…require("./src/lib/pure/datetime.ts")…'` ‏תחת v25.9.0 ‏ותחת v22.23.2 | `16.8.2026, 13:10:02` ‏בשתיהן. ‏גם `node dev/probe-utc-migration.mjs` ‏עובר בשתיהן |
| 13 | ‏בסיס נקי | `npm run check` · `npm run test:unit` · `TZ=UTC npm run test:unit` · `npm run build` (Node 22) | `0 errors and 0 warnings` · `# pass 92 # fail 0` (‏פעמיים) · `✓ built in 8.05s` + `✔ done` |
| 14 | ‏הייצור **‏כן** ‏רץ ‏ומכיל את אותה בעיה | `docs/decisions/inboxsms.md` (‏מדידה מול הייצור ב-21/08) | `0001 applied_at 2026-03-13` · `83 שורות (yemot 53 · zadarma 30)` — **53 ‏שורות ימות ערומות גם שם** |
| 15 | 🔴 **‏המיגרציה המוצעת רצה בפועל על 53 ‏השורות האמיתיות, ‏ואידמפוטנטית** | ‏על **‏עותק** ‏של ה-D1: `d1 migrations apply --local --persist-to`, ‏ואז שוב, ‏ואז `execute --file` ‏שוב | `0002_utc_receive_date.sql ✅` · `3 commands executed` · `yemot n=53 bare=0` · ‏שנייה: `No migrations to apply!` · ‏שלישית (`--file`): `2 commands executed`, `yemot n=53` — **‏ללא שינוי** |
| 16 | ‏53 ‏החותמות אחרי ההמרה זהות **‏אחת לאחת** ‏ל-`parseServerDate` | ‏השוואת כל 53 ‏הערכים | `match Intl exactly: True`, `mismatch: []`. ‏למשל `2026-08-16 13:10:02 → 2026-08-16T10:10:02.000Z` |

---

## §0.6 — ‏השער: ‏מה נמסר, ‏מה שיניתי, ‏ולמה

‏פקודת-המשימה §8ב ‏מסרה שער ‏עם 8 ‏שורות (3 ‏אדומות). **‏מצאתי בו שלוש נקודות-עיוורון
‏ותיקנתי אותן** (`ef6e7d0`, `181985c`). ‏זו **‏סטייה מוצהרת מ-§8ב** — ‏הפלט המצוטט שם
‏אינו הפלט הנוכחי.

| # | ‏העיוורון | ‏מה נוסף |
|---|---|---|
| 1 | ‏סעיפים 2 ‏ו-3 ‏תלויים במצב ה-D1. ‏ב-worktree ‏חדש הוא **‏ריק** ⇒ ‏מימוש **‏בלי מיגרציה** ‏עובר את כל השער | **‏סעיף 0** — ‏דורש ≥53 ‏שורות ימות ‏לפני הסנכרון |
| 2 | 53 ‏השורות מכסות קיץ וחורף ‏אבל **‏לא יום-מעבר** (‏עובדה 4) ⇒ ‏חישוב-מעבר שגוי בשבוע עובר | **‏סעיף 7** — `dev/probe-utc-migration.mjs`, 1833 ‏חותמות סינתטיות |
| 3 | ‏סעיף 6 ‏בדק את `formatServerDate` — ‏פונקציה שאינה בשימוש במוצר (‏עובדה 11) | **‏סעיף 6ב** — ‏שתי בדיקות-`grep` ‏על `Message.svelte` |

**‏פלט השער על ה-base ‏אחרי ההקשחה** (‏הורץ, ‏כלשונו):

```
--- 0. תנאי-מוקדם: ב-D1 המקומי יש את שורות ימות שלפני ההמרה ---
    ✓ שורות ימות ב-D1 לפני הסנכרון ok
--- 1. סנכרון ראשוני ---
--- 2. כל חותמת ב-D1 היא UTC עם Z ---
    ✗ שורות ימות שאינן ISO-Z           53 (צפוי 0)
    ✗ שורות כלשהן שאינן ISO-Z         53 (צפוי 0)
--- 3. ההמרה נכונה סמנטית, לא רק בפורמט ---
    ✗ 13:10:02 שעון ישראל → 10:10:02Z     0 (צפוי 1)
    ✓ לא נשמרה כ-13:10:02Z (המרה שלא קרתה) 0
--- 4. סנכרון חוזר אינו מכפיל (הדדופ שרד את ההמרה) ---
    ✓ אותה ספירה אחרי סנכרון שני 57
--- 5. זדרמה ממשיכה להיכתב UTC ---
    ✓ ההודעה החדשה ISO-Z                  1
--- 6. התצוגה ממירה חזרה לשעון ישראל ---
    ✓ formatServerDate מציג שעון ישראל  yes
    ✗ Message.svelte קורא ל-formatServerDate    0 (צפוי 1)
    ✗ אין toLocaleString ערום על receive_date 1 (צפוי 0)
--- 7. המיגרציה נכונה גם על ימי-המעבר (סינתטי — אינו נוגע ב-D1 המקומי) ---
    ✗ פרוב המיגרציה                      PROBE_UTC: ERR migrations/0002_*.sql: נמצאו 0 קבצים (צפוי 1) (צפוי PROBE_UTC: bare=1833 mismatches=0 iso_untouched=2 idempotent=yes anchors=3/3 healed=3/3)
GATE: FAIL
```

**11 ‏שורות: 6 ‏אדומות, 5 ‏ירוקות.** ‏המספר בסעיף 4 (57) ‏גדל בשורה בכל הרצה — ‏זה תקין.

> ‏הודאה על סעיף 6ב: ‏אלו **‏בדיקות-צורה** (grep), ‏לא כוח-אבחנה מלא. ‏רינדור אמיתי
> ‏של הרכיב היה דורש SSR ‏מאחורי התחברות. ‏הן תופסות בדיוק את הרגרסיה שעובדה 10
> ‏מודדת, ‏ולא יותר. ‏זו ההצדקה שלהן ‏וגם הגבול שלהן.

---

## §1 — ‏מטרה

‏אחרי הסלייс, **‏כל** ‏חותמת ב-`messages.receive_date` ‏היא ISO-8601 ‏ב-UTC ‏עם `Z`,
‏משני הספקים, ‏גם בשורות שכבר היו. ‏המשתמשת ‏רואה בדיוק את מה שראתה עד היום —
‏שעון ישראל — ‏אבל עכשיו **‏בלי תלות באזור-הזמן של הדפדפן שלה ‏או של ה-SSR**.
‏צרכן חיצוני שמפרסר את השדה מקבל את הזמן הנכון ‏ולא 3 ‏שעות סטייה,
‏ו-`ORDER BY receive_date` ‏ב-SQL ‏חוזר להיות מיון נכון ‏ולא לקסיקוגרפי-מקרי.

---

## §2 — Scope

| ‏פיצ'ר | ‏כן/לא | ‏לאן |
|---|:---:|---|
| `toUtcIso` ‏ב-`datetime.ts` + ‏טסטים | ✅ | ‏בסלייс — ‏קומיט 1 |
| ‏המרה בכתיבה במסלול ימות | ✅ | ‏קומיט 2 |
| `migrations/0002` ‏לשורות הקיימות | ✅ | ‏קומיט 3 |
| `Message.svelte` → `formatServerDate` | ✅ | ‏קומיט 4 |
| ‏עדכון תיעוד (walkthrough + ‏הערה ב-`messageFilters`) | ✅ | ‏קומיט 5 |
| ‏שינוי הסכימה / ‏מפתח הדדופ | ❌ | ‏מחוץ ל-scope (‏פקודת-המשימה §2) |
| ‏שדות זמן אחרים (`created_at`) | ❌ | ‏מחוץ ל-scope |
| ‏מיון ב-SQL ‏במקום ב-JS | ❌ | ‏מחוץ ל-scope — ‏ראה §9 ‏ש"פ 2 |
| ‏עיצוב התצוגה | ❌ | ‏מחוץ ל-scope (‏פקודת-המשימה §2) |
| ‏הרצת המיגרציה ב**‏ייצור** | ❌ | **‏פעולת המשתמשת.** ‏ראה §10 |
| `MockDB` / `MockKV` | ❌ | ‏פקודת-המשימה §8ג ‏מוציאה אותם במפורש |

---

## §3 — ‏דיאגרמה

```
                 ┌──────────────────────────┐
                 │  call2all (ימות) API     │
                 │  receive_date ערום,      │
                 │  שעון ישראל, בלי אזור    │
                 └───────────┬──────────────┘
                             │  "2026-08-16 13:10:02"
                             ▼
   ┌───────────────────────────────────────────────┐
   │ providers/yemot.ts  fetchMessages()  ← משתנה  │  קומיט 2
   │   rows.map(m => ({...m,                       │
   │     receive_date: toUtcIso(m.receive_date)}))  │
   └───────────┬───────────────────────────────────┘
               │  "2026-08-16T10:10:02.000Z"
               ▼
   ┌───────────────────────────────┐      ┌──────────────────────────┐
   │ pure/datetime.ts   ← משתנה    │      │ providers/zadarma.ts     │
   │   parseServerDate  (קיים)     │      │  new Date().toISOString()│
   │   formatServerDate (קיים)     │      │  ← לא נוגעים. כבר UTC    │
   │   toUtcIso         ← חדש      │      └───────────┬──────────────┘
   └───────────────────────────────┘                  │
               │                                      │
               ▼                                      ▼
   ┌────────────────────────────────────────────────────────────────┐
   │ D1  messages.receive_date       UNIQUE(source,receive_date,…)  │
   │   לפני:  53 ערומות  +  N ב-ISO-Z                               │
   │   אחרי:  הכול ISO-Z                                            │
   └───────────┬────────────────────────────────────────────────────┘
               ▲                          │
               │ קומיט 3                  │
   ┌───────────┴─────────────────┐        ▼
   │ migrations/0002_…​.sql  ← חדש│   ┌──────────────────────────────┐
   │  (1) ריפוי כפילויות-פריסה   │   │ pure/messageFilters.ts       │
   │  (2) UPDATE עם CASE ל-DST   │   │  parseServerDate — לא משתנה  │
   └─────────────────────────────┘   └───────────┬──────────────────┘
                                                 ▼
                                     ┌──────────────────────────────┐
                                     │ components/Message.svelte    │  קומיט 4
                                     │  formatServerDate(…) ← משתנה │
                                     │  תמיד שעון ישראל, בכל TZ     │
                                     └──────────────────────────────┘
```

---

## §4 — Commits ‏בסדר

> **‏סדר-התלות אינו שרירותי.** ‏קומיט 2 ‏לפני 3 ‏הוא ‏מה שפקודת-המשימה §9 ‏ממליצה,
> ‏אבל הוא יוצר חלון: ‏בין 2 ‏ל-3, **‏אל תריץ סנכרון** (‏ולכן: ‏אל תריץ את השער).
> ‏אם בכל זאת הרצת — ‏המיגרציה של קומיט 3 ‏עדיין תעבוד, ‏כי ‏שלב-הריפוי שבה מטפל
> ‏בדיוק במצב הזה. ‏זה בכוונה: ‏זה **‏גם** ‏מה שיקרה בייצור בין הפריסה להרצת המיגרציה.

### Commit 1 — `toUtcIso` ‏במודול הטהור (approach: **tdd**)

**‏קבצים שמשתנים**:
- `src/lib/pure/datetime.ts` — ‏מוסיף ‏פונקציה ‏אחת. **‏לא נוגע** ‏ב-`parseServerDate`,
  ‏ב-`formatServerDate`, ‏ב-`timezoneOffsetMs` ‏או ב-`BARE_DATETIME`.
- `src/lib/pure/datetime.test.ts` — ‏מוסיף `describe('toUtcIso')`.

**API skeleton** (‏החתימה מדויקת — ‏אסור לשנות):

```ts
/**
 * מנרמל חותמת לצורת האחסון היחידה: ISO-8601 ב-UTC עם `Z`.
 * קלט שכבר נושא אזור-זמן עובר כמות שהוא (הפונקציה **אידמפוטנטית**).
 * קלט שאינו ניתן לפרסינג מוחזר כמחרוזת כמות שהיא — **המודול טהור ואינו רושם ללוג**;
 * הרישום הוא באחריות הקורא (ראו `yemot.ts`).
 */
export function toUtcIso(value: unknown, timeZone: string = DEFAULT_TIMEZONE): string {
	const ts = parseServerDate(value, timeZone);
	if (!Number.isFinite(ts)) return String(value ?? '');
	return new Date(ts).toISOString();
}
```

**‏הטסטים — ‏הערכים האלה, ‏נמדדו** (‏מרדכי הריץ את המימוש למעלה מול `datetime.ts` ‏האמיתי):

| ‏קלט | ‏פלט |
|---|---|
| `'2026-08-16 13:10:02'` | `'2026-08-16T10:10:02.000Z'` (IDT, +3) |
| `'2026-01-15 12:00:00'` | `'2026-01-15T10:00:00.000Z'` (IST, +2) |
| `'2025-07-15 12:00:00'` | `'2025-07-15T09:00:00.000Z'` |
| `'2026-08-16T10:10:02.000Z'` | `'2026-08-16T10:10:02.000Z'` — **‏אידמפוטנטי** |
| `'2026-08-16T13:10:02'` | `'2026-08-16T10:10:02.000Z'` — ‏מפריד `T` ‏בלי אזור = ‏עדיין ערום |
| `'2026-08-16 13:10'` | `'2026-08-16T10:10:00.000Z'` — ‏שניות חסרות |
| `'לא תאריך'` | `'לא תאריך'` |
| `''` / `null` / `undefined` | `''` |

‏🔴 **‏טסט-חובה נוסף — ‏אי-תלות ב-TZ ‏של המכונה**: ‏קריאה מפורשת עם
`toUtcIso('2026-08-16 13:10:02', 'UTC')` ‏חייבת להחזיר `'2026-08-16T13:10:02.000Z'`.
‏בלי הטסט הזה, ‏מימוש שמתעלם מהפרמטר `timeZone` ‏עובר את כל השאר.

**Verification**:

```bash
npm run test:unit           # 92 → ≥100 (‏תשע הצהרות; ‏המספר תלוי בקיבוץ)
TZ=UTC npm run test:unit    # אותו מספר בדיוק
TZ=America/New_York npm run test:unit
npm run check               # 0 errors, 0 warnings
```

### Commit 2 — ‏המרה בכתיבה במסלול ימות (approach: **integration**)

**‏קבצים שמשתנים**:
- `src/lib/server/providers/yemot.ts` — ‏שורות היבוא + ‏גוף `YemotProvider.fetchMessages`.
  **‏לא נוגע** ‏ב-`apiClient`, ‏ב-`getApiToken` ‏או בטיפוסים.

**‏גוש הקוד המלא להחלפה** — grep anchor: `Yemot: שליפת הודעות`
(‏מחליף את **‏כל** ‏המתודה `async fetchMessages(): Promise<Message[]>` ‏שבתוך `class YemotProvider`;
‏בזמן הכתיבה ‏שורות 105-111, ‏אבל **‏עגן בטקסט ‏ולא במספר**):

```ts
	async fetchMessages(): Promise<Message[]> {
		apiLogger.debug('Yemot: שליפת הודעות');
		const token = await getApiToken();
		const rows = await apiClient.getMessages(token);
		// ימות מחזירה `receive_date` **ערום** בשעון ישראל (נמדד: 53/53 השורות).
		// האחסון אחיד ב-UTC, ולכן ההמרה כאן — בגבול שבו הפורמט הזר נכנס.
		const messages = rows.map((m) => {
			const receive_date = toUtcIso(m.receive_date);
			if (!ISO_Z_RE.test(receive_date)) {
				// לא מפילים את המשיכה בגלל שורה אחת — אבל משאירים ראיה.
				apiLogger.warn({ receive_date: m.receive_date }, 'YEMOT_DATE_UNPARSED');
			}
			return { ...m, receive_date };
		});
		apiLogger.debug({ count: messages.length }, 'Yemot: התקבלו הודעות');
		return messages;
	}
```

‏ובראש הקובץ, ‏מעל ה-class:

```ts
import { toUtcIso } from '$lib/pure/datetime';

const ISO_Z_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
```

> ⚠️ ‏אל תייבא את `ISO_Z_RE` ‏מ-`db/dedup.ts` — ‏שם הוא `const` ‏פרטי ‏עם **‏קבוצות-לכידה**
> ‏למטרה אחרת (`bumpReceiveDate`), ‏ואינו מיוצא. ‏הגדרה מקומית, ‏שתי שורות.
>
> ⚠️ `yemot.ts` ‏מייבא `$env/dynamic/private` ⇒ **‏אי אפשר לכתוב לו טסט-יוניט**
> ‏ב-`node --test` (‏ה-alias ‏אינו נפתר). ‏הכיסוי שלו הוא ‏השער — ‏ראה §5 M2.

**Verification**:

```bash
npm run check
npm run test:unit
grep -n "toUtcIso\|YEMOT_DATE_UNPARSED" src/lib/server/providers/yemot.ts   # 3 שורות
# ⛔ אל תריץ סנכרון/שער כאן — ראה ההערה בראש §4.
```

### Commit 3 — `migrations/0002` ‏לשורות הקיימות (approach: **integration**)

**‏קובץ חדש**: `migrations/0002_utc_receive_date.sql` — **‏השם הזה בדיוק**
(‏הפרוב מחפש `^0002_.*\.sql$` ‏ודורש **‏קובץ אחד** ‏שמתאים).

**‏התוכן המדויק. ‏אל תשנה אותו** — ‏הוא הושווה ל-`parseServerDate` ‏על 9,248 ‏חותמות
(‏עובדה 7) ‏ועל 53 ‏השורות האמיתיות (‏אפס פערים):

```sql
-- ‏שלב 1 — ‏ריפוי: ‏שורה ערומה שכבר קיבלה תאום-ISO.
-- ‏קורה כשהקוד נפרס ‏ומשיכה אחת נכנסה **‏לפני** ‏שהמיגרציה רצה. ‏בלי השלב הזה
-- ‏ה-UPDATE ‏שלמטה מתנגש ב-UNIQUE ‏ו**‏קורס** — ‏נמדד:
-- `D1_ERROR: UNIQUE constraint failed: messages.source, messages.receive_date, messages.provider`
DELETE FROM messages AS m
WHERE m.receive_date LIKE '____-__-__ __:__:__'
  AND EXISTS (
    SELECT 1 FROM messages t
    WHERE t.source = m.source
      AND t.provider = m.provider
      AND t.receive_date =
        CASE
          WHEN m.receive_date >= strftime('%Y-%m-%d 03:00:00', date(substr(m.receive_date, 1, 4) || '-04-01', 'weekday 0', '-9 days'))
           AND m.receive_date <  strftime('%Y-%m-%d 01:00:00', date(substr(m.receive_date, 1, 4) || '-11-01', 'weekday 0', '-7 days'))
          THEN strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(m.receive_date, '-3 hours'))
          ELSE strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(m.receive_date, '-2 hours'))
        END
  );

-- ‏שלב 2 — ‏ההמרה. `date(Y||'-04-01','weekday 0','-9 days')` ‏הוא "‏השישי שלפני יום
-- ‏ראשון האחרון במרץ"; `date(Y||'-11-01','weekday 0','-7 days')` ‏הוא "‏יום ראשון
-- ‏האחרון באוקטובר". ‏השעות 03:00/01:00 ‏אינן שרירותיות — ‏ראה סיכון 5.
UPDATE messages
SET receive_date =
  CASE
    WHEN receive_date >= strftime('%Y-%m-%d 03:00:00', date(substr(receive_date, 1, 4) || '-04-01', 'weekday 0', '-9 days'))
     AND receive_date <  strftime('%Y-%m-%d 01:00:00', date(substr(receive_date, 1, 4) || '-11-01', 'weekday 0', '-7 days'))
    THEN strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(receive_date, '-3 hours'))
    ELSE strftime('%Y-%m-%dT%H:%M:%S.000Z', datetime(receive_date, '-2 hours'))
  END
WHERE receive_date LIKE '____-__-__ __:__:__';
```

**‏הרצה מקומית** (‏אחרי שהקובץ קיים):

```bash
node dev/probe-utc-migration.mjs
# צפוי: PROBE_UTC: bare=1833 mismatches=0 iso_untouched=2 idempotent=yes anchors=3/3 healed=3/3

npx wrangler d1 migrations apply sms-inbox-db --local
npx wrangler d1 execute sms-inbox-db --local \
  --command="SELECT count(*) bare FROM messages WHERE receive_date LIKE '____-__-__ __:__:__'"   # 0
npx wrangler d1 execute sms-inbox-db --local \
  --command="SELECT count(*) n FROM messages WHERE provider='yemot' AND receive_date='2026-08-16T10:10:02.000Z'"  # 1
npx wrangler d1 execute sms-inbox-db --local \
  --command="SELECT count(*) n FROM messages WHERE provider='yemot'"   # 53 — לא 106
```

> `migrations apply --local` ‏עובד כאן ‏כי הפנקס תקין (‏עובדה 9). ‏אם משום מה הוא מדפיס
> `No migrations to apply!` ‏בעוד יש שורות ערומות — ‏זו מלכודת 2; ‏הרץ
> `d1 execute --file=migrations/0002_utc_receive_date.sql` ‏ותעד כסטייה.

**Verification**: ‏אחרי הקומיט הזה **‏הרם שרת ‏והרץ את השער המלא**.
‏צפוי: ‏סעיפים 0-5 ‏ו-7 ‏ירוקים, **‏סעיף 6ב ‏עדיין אדום** (‏קומיט 4).

### Commit 4 — ‏התצוגה חוזרת לשעון ישראל, ‏בכל אזור-זמן (approach: **integration**)

**‏קבצים שמשתנים**:
- `src/lib/components/Message.svelte` — ‏שורת היבוא + ‏שורה 32.

**‏שינוי מדויק**:

> ‏החלף — grep anchor: `new Date(message.receive_date).toLocaleString()`
>
> ```svelte
> <span>תאריך: {new Date(message.receive_date).toLocaleString()}</span>
> ```
> ‏ב:
> ```svelte
> <span>תאריך: {formatServerDate(message.receive_date)}</span>
> ```
>
> ‏ובבלוק ה-`<script lang="ts">`, ‏אחרי `import { formatPhone }`:
> ```ts
> 	import { formatServerDate } from '$lib/pure/datetime';
> ```

**‏למה זה בסלייס ‏ולא "‏ליטוש"**: ‏עובדה 10. ‏עד היום `new Date('2026-08-16 13:10:02')`
‏מפורש כזמן **‏מקומי** ‏ומוצג באותו אזור — ‏ולכן הוא נראה נכון בכל דפדפן, ‏במקרה.
‏אחרי ההמרה הקלט הוא `…T10:10:02.000Z` ‏והתצוגה הופכת ל-`12:10:02` ‏בברלין,
`6:10:02` ‏בניו-יורק, ‏ו-`10:10:02` ‏ב-SSR ‏של Cloudflare (‏שרץ ב-UTC) — ‏כלומר
**‏גם המשתמשת בישראל תראה הבזק של 10:10 ‏לפני ה-hydration.** ‏הסלייс **‏מייצר**
‏את הרגרסיה הזאת ‏ולכן חייב לסגור אותה.

**Verification**:

```bash
npm run check
GATE_PORT=5273 ./dev/gate-utc.sh      # צפוי: GATE: PASS, 11/11
```

### Commit 5 — ‏תיעוד (approach: **none**)

**‏קבצים שמשתנים**:
- `src/lib/pure/messageFilters.ts` — **‏רק ההערה** ‏בשורות 39-40. ‏היא טוענת
  "‏ב-D1 ‏מעורבים שני פורמטים"‏ — ‏זה כבר לא נכון. ‏נסח מחדש: ‏המיון נשאר ב-JS
  ‏כרשת-ביטחון ‏ומפני ש-`sinceSeconds` ‏ממילא מפרסר, **‏ולא** ‏מפני שיש שני פורמטים.
  🔴 **‏אל תמחק את המיון ‏ואל תעביר אותו ל-SQL** — ‏ראה §9 ‏ש"פ 2.
- `src/lib/server/db/mock.ts` — **‏רק ההערה** ‏אם צריך: `getAllMessages` ‏ממיין
  ב-`localeCompare`, ‏ומעכשיו זה מיון נכון ‏ולא מקרי. ‏הקוד עצמו לא משתנה.
- `docs/walkthrough.md` — ‏רשומה חדשה בסגנון הקיים: ‏מה נעשה, DoD ‏עם ‏הפקודה
  ‏והפלט, ‏קבצים ששונו, ‏וסטיות.
- `README.md` — ‏אם יש שם טענה על פורמט התאריך. (`grep -n 'תאריך' README.md`
  ‏מחזיר שתי שורות תיאוריות בלבד — ‏ייתכן שאין מה לעדכן. ‏אל תמציא.)

> 🔴 **‏יומן-ההחלטות (`docs/decisions/InboxSMS.md`) ‏אינו קומיט שלך.** ‏מרדכי כותב
> ‏אותו. ‏אל תיגע בו.

**Verification**: `npm run check` · `npm run test:unit` · `npm run build` (Node 22).

---

## §5 — ‏טבלת המוטציות: ‏מה כל שורת-שער באמת תופסת

> ‏חובה על **‏המאמת** (‏כלב), ‏לא על אליעזר. ‏אחרי כל מוטציה — ‏החזר ‏ווודא `git diff` ‏ריק.
> ‏חמש השורות של הפרוב **‏נמדדו כבר ע"י מרדכי** ‏על ה-base ‏ומצוינות ככאלה.
>
> 🔴 **‏הנחת-הבסיס של M3-M8**: ‏השער **‏אינו מריץ מיגרציות**, ‏ובנקודת-האימות ה-D1
> ‏המקומי **‏כבר מומר**. ‏לכן עריכה של קובץ המיגרציה — ‏או מחיקתו — **‏אינה משנה
> ‏את תוכן ה-D1**, ‏וסעיפים 2 ‏ו-3 ‏נשארים ירוקים. ‏זו בדיוק הסיבה שסעיף 7 ‏קיים:
> ‏אחרי ההרצה הראשונה של המיגרציה, **‏הוא הדבר היחיד שבודק את הארטיפקט עצמו**.
> ‏מי שרוצה לבדוק את המיגרציה שוב על נתונים אמיתיים חייב ‏להחזיר עותק ערום:
> `rm -rf .wrangler/state && cp -r ../../.wrangler/state .wrangler/state`.

| # | ‏המוטציה | ‏מה **‏חייב** ‏ליפול | ‏מדוד? |
|---|---|---|:---:|
| M1 | ‏החלף את ‏גוף `toUtcIso` ‏ב-`String(value).replace(' ','T') + '.000Z'` ‏(‏המרה טקסטואלית) | ‏טסטי קומיט 1 · ‏בשער: **‏רק ‏שורה 3ב** (`לא נשמרה כ-13:10:02Z` → `1`, ‏צפוי `0`). ‏שורה 2 ‏נשארת ירוקה ‏כי הפורמט תקין, ‏ושורה 3א ‏ירוקה ‏כי השורה הנכונה כבר קיימת מהמיגרציה. **‏זו מלכודת ההמרה-שלא-קרתה של §8ב, ‏והיא עובדת** | – |
| M2 | ‏מחק את ה-`.map(...)` ‏מ-`yemot.ts` ‏(‏החזר את הגוף המקורי) | **‏רק סעיף 2** (53 ‏שורות ערומות חדשות נכנסות בסנכרון). 3, 4 ‏ו-7 ‏נשארים ירוקים | – |
| M3 | ‏מחק את `migrations/0002_utc_receive_date.sql` | **‏רק סעיף 7** (`ERR … נמצאו 0 קבצים`). ‏סעיפים 2 ‏ו-3 ‏נשארים ירוקים — ‏ה-D1 ‏כבר מומר | ✅ ‏נמדד |
| M4 | ‏בקובץ המיגרציה: `'-2 hours'` → `'-3 hours'` ‏(‏בשני המקומות) | ‏**‏רק** ‏סעיף 7: `mismatches=732 anchors=2/3 healed=2/3`. ‏סעיפים 2 ‏ו-3 ‏נשארים **‏ירוקים** — ‏זו בדיוק העיוורון שהפרוב סוגר | ✅ ‏נמדד |
| M5 | ‏בקובץ המיגרציה: `'-9 days'` → `'-2 days'` ‏(‏יום-מעבר מוזז בשבוע) | ‏**‏רק** ‏סעיף 7: `mismatches=519 anchors=3/3 healed=2/3`. ‏שים לב: `anchors=3/3` — ‏העוגנים **‏אינם** ‏תופסים אותה | ✅ ‏נמדד |
| M6 | ‏בקובץ המיגרציה: ‏החלף את שני השלבים ב-`UPDATE … replace(receive_date,' ','T')\|\|'.000Z'` | **‏רק סעיף 7**: `mismatches=1833 anchors=0/3 healed=0/3`. ‏זו מלכודת ההמרה-הטקסטואלית של §8ב — ‏ובמיגרציה **‏רק הפרוב** ‏תופס אותה | ✅ ‏נמדד |
| M7 | ‏מחק את **‏שלב 1** ‏(‏הריפוי) ‏מהמיגרציה | ‏**‏רק** ‏סעיף 7: `PROBE_UTC: ERR D1_ERROR: UNIQUE constraint failed: …`. ‏ה-D1 ‏המקומי **‏אינו** ‏מכיל התנגשות כזאת ⇒ ‏רק הפרוב מכריח את השלב | ✅ ‏נמדד |
| M8 | ‏מחק את `WHERE receive_date LIKE '____-__-__ __:__:__'` ‏משלב 2 | ‏סעיף 7: `idempotent=no iso_untouched=0 mismatches=1833` | ✅ ‏נמדד |
| M9 | ‏החזר את `new Date(message.receive_date).toLocaleString()` ‏ב-`Message.svelte` | ‏**‏רק** ‏סעיף 6ב (‏שתי השורות) | – |
| M10 | ‏מחק את שלב-העתקת `.wrangler/state` (‏הרץ את השער ב-worktree ‏עם D1 ‏ריק) | **‏רק סעיף 0**. ‏זה מוכיח שסעיף 0 ‏הוא מה שמגן על 2 ‏ו-3 | – |

> ‏מוטציה שלא הפילה את מה שנטען = ‏שורת-שער בלי כוח-אבחנה. **‏דווח על כך** ‏ואל
> "‏תתקן"‏ ‏אותה. ‏זו הייתה ההוראה בסלייс הקודם ‏והיא הניבה את ממצא M3 ‏שם.

---

## §6 — DoD verifiable

| # | ‏בדיקה | ‏איך | ‏צפוי |
|---|---|---|---|
| 1 | typecheck | `npm run check` | `0 errors and 0 warnings` |
| 2 | ‏יוניט | `npm run test:unit` | `# fail 0`, ‏ו-**‏יותר** ‏מ-92 ‏טסטים (‏הבסיס). ‏צפוי ~101 |
| 3 | ‏יוניט ‏בלי-TZ | `TZ=UTC npm run test:unit` ‏ו-`TZ=America/New_York npm run test:unit` | ‏אותו מספר בדיוק כמו 2 |
| 4 | build | `fnm use 22 && npm run build` | exit 0, `✓ built` |
| 5 | **‏השער** | `GATE_PORT=5273 ./dev/gate-utc.sh` | `GATE: PASS`, **11/11** |
| 6 | ‏הפרוב לבדו | `node dev/probe-utc-migration.mjs` | `bare=1833 mismatches=0 iso_untouched=2 idempotent=yes anchors=3/3 healed=3/3` |
| 7 | **‏אידמפוטנטיות על נתונים אמיתיים** (‏פקודת-המשימה §6.1) | `npx wrangler d1 execute … --file=migrations/0002_utc_receive_date.sql` **‏פעם שנייה**, ‏ואז `SELECT count(*) n FROM messages WHERE provider='yemot'` | `53` — ‏ללא שינוי, ‏ובלי שגיאה |
| 8 | ‏אפס שורות ערומות | `SELECT count(*) n FROM messages WHERE receive_date LIKE '____-__-__ __:__:__'` | `0` |
| 9 | ‏אפס כפילויות | `SELECT count(*) n FROM messages WHERE provider='yemot'` | `53` — **‏לא 106** |
| 10 | ‏אי-רגרסיה A | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | `GATE: PASS` |
| 11 | ‏אי-רגרסיה B | `GATE_PORT=5273 GATE_PORT2=5275 ./dev/gate-dedup.sh` | `GATE: PASS`, 13/13. ⚠️ **‏אחרון** — ‏הוא עושה `DROP TABLE` (‏סיכון 8) |
| 12 | ‏הסכימה לא נגעה | `git diff integration/run-utc-timestamps -- migrations/0001_create_messages.sql` | ‏פלט ריק |
| 13 | ‏השער ‏והפרוב לא נגעו | `git diff integration/run-utc-timestamps -- dev/gate-utc.sh dev/probe-utc-migration.mjs` | ‏פלט ריק |
| 14 | ‏אין `--remote` ‏בקוד ‏ובסקריפטים | `grep -rn -- '--remote' dev/ src/ migrations/ package.json` | **‏פלט ריק** (‏נמדד על ה-base). ⚠️ ‏אל תכלול `docs/` — §10 ‏של הבריף מכיל בכוונה את הפקודות שה**‏משתמשת** ‏תריץ |
| 15 | ‏ראיה על תאריך לא-נפרס | `grep -rn 'YEMOT_DATE_UNPARSED' src/` | ‏שורה אחת ב-`yemot.ts` |
| 16 | ‏אפס יתומים | `ss -ltnH "sport = :5273"` ‏אחרי הכיבוי | ‏ריק |

---

## §6.5 — ‏סיכונים ‏ומיטיגציות

| # | ‏סיכון | ‏מקור | ‏מיטיגציה |
|---|---|---|---|
| 1 | **‏המיגרציה לא רצה ⇒ 53 ‏כפילויות** ‏במשיכה הבאה | ‏פקודת-המשימה §3.2; **‏נמדד** — ‏עובדה 5 (53→106) | ‏קומיט 3 · ‏סעיפים 2 ‏ו-7 ‏בשער · §10 (‏מסירה לייצור) · ‏שלב-הריפוי במיגרציה |
| 2 | **‏המרה טקסטואלית** (T+Z ‏בלי הזזת שעות) ‏עוברת בדיקת-פורמט | ‏פקודת-המשימה §8ב | ‏שורה 3ב ‏בשער (M1) · `anchors=0/3` ‏בפרוב (M6) |
| 3 | **DST ‏מתעלמים ממנו** ⇒ 25 ‏שורות שגויות בשעה | ‏עובדה 3 | ‏הפרוב: `mismatches=732` ‏על `-3 hours` ‏קבוע (M4) |
| 4 | **‏יום-המעבר מחושב שגוי** ‏ועובר על הנתונים האמיתיים | ‏עובדה 4 — ‏אין אף שורה ביום-מעבר | ‏הפרוב סורק **‏שעה-שעה** ‏סביב שני המעברים ב-4 ‏שנים: `mismatches=519` (M5) |
| 5 | 🔴 **‏פער בין SQL ‏ל-JS ‏בשעה הפתולוגית** ⇒ ‏כפילות ‏שנוצרת בדיוק פעם בשנה | ‏עובדה 7ב — ‏עם גבולות 02:00/02:00 ‏היו 32 ‏פערים ב-9,248 ‏חותמות | ‏הגבולות **03:00 / 01:00** ‏נבחרו כדי לשחזר את `parseServerDate` ‏בית-בית, ‏כולל ‏השעה שאינה קיימת באביב ‏והשעה הכפולה בסתיו. ‏אחרי הבחירה: **‏אפס פערים**. ‏🔴 **‏אל תשנה את שתי השעות האלה** ‏גם אם הן נראות "‏לא נכונות"‏ — ‏הן מכוילות, ‏לא שרירותיות |
| 6 | **‏חוק שעון-הקיץ ‏לפני 2013 ‏היה אחר** ⇒ ‏שורה עתיקה תומר שגוי | ‏פקודת-המשימה §8ג ("‏לא נבדק מול טבלת IANA ‏היסטורית") | ‏הנתונים מתחילים ב-**2025-05-26** (‏עובדה 1) ⇒ ‏לא רלוונטי היום. ‏מתועד כמגבלה ‏ולא כבאג. ‏אם אי-פעם ייובאו נתונים מלפני 2013 — ‏זה סלייс חדש |
| 7 | **`Intl` ‏לא נתמך ב-workerd** ⇒ ‏המרה בכתיבה תישבר **‏רק בייצור** | ‏הנחה שהייתה קלה להניח ‏ולא לבדוק | ‏**‏נמדד מול workerd ‏עצמו** — ‏עובדה 6 (`summer:3 winter:2`) |
| 8 | **`gate-dedup.sh` ‏עושה `DROP TABLE messages`** ‏ומשחזר סכימה ריקה | ‏אביגיל r2 ‏בסלייс הקודם, ‏ממצא 7 | ‏הרץ אותו **‏אחרון** (DoD 11), ‏ורק **‏מתוך ה-worktree**. ‏שורות זדרמה שלך יאבדו (`fetchMessages(): []`), ‏שורות ימות ישוחזרו ב-`/api/sync`. ‏אם צריך שוב מצב-לפני: `cp -r ../../.wrangler/state .wrangler/state` |
| 9 | **‏שרת יתום מחזיק את הפורט** | `npx vite dev` ‏מריץ שני תהליכים; `kill $!` ‏הורג רק את העטיפה | ‏מתכון ההרמה/‏כיבוי ב-§0 · DoD 16 · ❌ `pkill`/`killall` ‏אסורים |
| 10 | **‏הפרוב נכשל אקראית** ‏ב-`AssertionError: message?.id === id` ‏של ה-proxy ‏של miniflare | ‏נמדד: **‏פעם אחת ב-21 ‏הרצות**, ‏בשתי גרסאות node | ‏הפרוב לוכד **‏חריגות** ‏ומנסה עד 3 ‏פעמים; ‏תוצאה שגויה (`mismatches>0`) ‏אינה מנוסה שוב. ‏אם בכל זאת קיבלת `PROBE_UTC: ERR` ‏עם ההודעה הזאת — ‏הרץ שוב פעם אחת ‏ותעד |
| 11 | **‏שורות 6ב ‏הן `grep`** ⇒ ‏מימוש שקורא ל-`formatServerDate` ‏במקום שגוי עובר | ‏מודה בכך במפורש ב-§0.6 | ‏מגובה בעובדה 10 (‏מדידה חוצת-אזורים) ‏ובטסט אי-תלות-ב-TZ ‏של קומיט 1 |

---

## §7 — Escalation triggers — ‏עצור ‏ושאל את מרדכי

- ‏מוטציה מ-§5 **‏לא הפילה** ‏את מה שנטען, ‏או הפילה **‏יותר**.
- **‏המיגרציה אינה יכולה להיות אידמפוטנטית** — ‏זהו תנאי-עצירה מפורש
  (‏פקודת-המשימה §6.1).
- ‏מתברר ש**‏צריך לגעת בייצור** ‏כדי לאמת — ‏תנאי-עצירה §6.2.
- ‏אתה משוכנע ששורה ב-`gate-utc.sh` ‏או ב-`probe-utc-migration.mjs` ‏שגויה.
  **‏אל תערוך אותם** — ‏דווח.
- ‏אתה רוצה לסטות מהתוכן המדויק של `migrations/0002` ‏או מחתימת `toUtcIso`.
- `npm run test:unit` ‏מחזיר ‏מספר שונה ‏תחת `TZ=UTC` — ‏סימן שנשאר תלוי-TZ.
- ‏פתחת 3+ ‏גישות לאותה בעיה ‏ואף אחת לא עבדה.

---

## §8 — Complexity score

| ‏פרמטר | ‏ניקוד |
|---|---|
| Refactor ‏של קוד קיים | +1 |
| Deploy ‏לפרודקשן מיד (‏המיגרציה תרוץ בייצור ע"י המשתמשת) | +2 |
| 3 ‏סלייסים אחרונים באזור החזירו bugs (`d1-migration-dedup`, `dedup-by-provider`) | +2 |
| Pure logic ‏חלקי (‏קומיט 1 ‏טהור ‏ומכוסה TDD) | -1 |
| Greenfield? ‏לא | 0 |
| >5 ‏קבצים ב->2 packages? ‏חבילה אחת | 0 |

**Score: 4/10** → tier: **`verifier-slice-light` (`calev`)** + **‏בדיקת-שלב אחרי קומיט 3**
(‏המיגרציה — ‏שם כל הסיכון).

---

## §9 — ‏שאלות פתוחות

| # | ‏שאלה | ‏ברירת מחדל | ‏חוסם? |
|---|---|---|:---:|
| 1 | ‏האם `created_at` ‏גם צריך נרמול? (‏הוא `datetime('now')` ‏של SQLite — UTC ‏בלי `Z`) | **‏לא בסלייс.** ‏אינו נקרא בשום מקום בקוד ‏ואינו במפתח הדדופ. ‏מחוץ ל-scope §2 | ❌ |
| 2 | ‏עכשיו שיש פורמט אחד — ‏להעביר את המיון ‏וה-`LIMIT` ל-SQL? | **‏לא בסלייс.** ‏זו הצדקת-הקיום של סלייс עתידי, ‏והמיון ב-JS ‏נשאר רשת-ביטחון. ‏מחוץ ל-scope §2 | ❌ |
| 3 | ‏מה אם ימות תחזיר חותמת לא-נפרסת? | ‏השורה נשמרת **‏כמות שהיא** ‏ונרשם `YEMOT_DATE_UNPARSED`. ‏השער יאדים בסעיף 2 — ‏וזה נכון: ‏האינווריאנט הופר | ❌ |
| 4 | ‏המיגרציה בייצור — ‏מי ‏ומתי? | **‏המשתמשת, ‏ולפני המשיכה הבאה מימות.** ‏ראה §10 | ❌ |

---

## §10 — ‏מסירה לייצור (‏למשתמשת — **‏לא** ‏לאליעזר ‏ולא לכלב)

> ‏אף אחד מהסוכנים אינו מריץ את זה. ‏מובא כאן כדי שיהיה **‏במקום אחד** ‏כשיגיע הרגע.

‏סדר הפעולות אינו קריטי בזכות שלב-הריפוי, ‏אבל **‏ככל שהפער קטן יותר, ‏פחות שורות
‏מיותרות נוצרות ונמחקות**:

```bash
npm run build && npx wrangler pages deploy          # 1. פריסה
npx wrangler d1 migrations apply sms-inbox-db --remote   # 2. מיד אחריה
npx wrangler d1 execute sms-inbox-db --remote \
  --command="SELECT count(*) bare FROM messages WHERE receive_date LIKE '____-__-__ __:__:__'"  # → 0
npx wrangler d1 execute sms-inbox-db --remote \
  --command="SELECT provider,count(*) n FROM messages GROUP BY provider"   # → yemot 53, zadarma ~30
```

‏אם `migrations apply --remote` ‏מדפיס `No migrations to apply!` ‏בעוד `bare > 0` —
‏זו מלכודת 2; ‏הרץ `d1 execute --remote --file=migrations/0002_utc_receive_date.sql`.
‏המיגרציה אידמפוטנטית ⇒ ‏הרצה כפולה בטוחה.

---

## ‏סטיות מהתכנון (‏מתעדכן ע"י executor ‏תוך כדי)

- ...
