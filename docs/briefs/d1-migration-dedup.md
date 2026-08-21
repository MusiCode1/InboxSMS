# ‏סלייס `d1-migration-dedup` — ‏בריף

> ## ⛔ תיקון עובדתי — 2026-08-21
>
> **הטענה שהמיגרציה לא הורצה בייצור ושהודעות נזרקו — שגויה.** נמדד ישירות:
>
> ```
> d1_migrations: 0001_create_messages.sql  applied_at 2026-03-13 11:28:34
> SELECT count(*) FROM messages  →  83   (yemot 53 · zadarma 30)
> newest receive_date            →  2026-08-19T18:02:04Z
> ```
>
> מקור הטעות: `wrangler d1 list` מציג `num_tables: 0` — **שדה מטא־נתונים
> מיושן**, לא ספירה חיה. הוא נלקח כראיה בלי אימות מול `sqlite_master`.
> הכשל המקומי (`no such table`) היה אמיתי, אבל **מקומי בלבד**.
>
> **מה שכן נכון ואומת בייצור:** באג הדדופ. אותה הודעה מ-`PENSlA` שמורה
> **שלוש פעמים** — כי `receive_date` נגזר מ-`Date.now()` והאילוץ לא תפס.
> תיקון הדדופ, תיקון ה-`/v1` ותיקון ה-POST הפגום נשארים תקפים במלואם.


> **‏תאריך**: 2026-08-20 · **‏גרסה**: r5 — **‏מאומת READY**
> **‏סוג מסמך**: ‏בריף ביצועי לסלייס
> **‏סטטוס**: ✅ **‏הושלם** — 5 commits, כל 12 שורות ה-DoD ירוקות (כולל 4 המוטציות). ראה `docs/walkthrough.md` ו-§סטיות מהתכנון בסוף מסמך זה.
> **‏אימות אביגיל**: r1 🟡(13,3🔴) · r2 🟡(10,1🔴) · r3 🟡(8,2🔴) · **r4 ✅ READY** (6 ‏ממצאים, ‏כולם הוטמעו) →
> ‏דוחות: `.../reports/InboxSMS/d1-migration-dedup-avigail{,-r2,-r3,-r4}.md`
> **Dispatch**: ‏מותר לאליעזר רק אם ‏אימות אביגיל = **READY**.
> **Complexity**: 5/10 (verifier: light — `calev`)
> **‏תלויות (`depends_on`)**: `[]` — ‏אין. ‏הסלייס בנוי ישירות על ענף-ההרצה.
> **Base**: **‏קצה** ‏הענף `integration/run-d1-migration-dedup` — ‏השתמש בשם הענף, ‏לא ב-hash.
> ‏(‏הבריף ‏ו-`.gitignore` ‏מקומטים בו. ‏ה-hash ‏זז בכל תיקון-בריף; ‏פינים ‏קשיחים ‏התיישנו כאן ‏3 ‏פעמים.)
> ‏(**‏לא** `1dd7122`. ‏אביגיל אימתה: `1dd7122` ‏הוא אב-קדמון, ‏ו-`dev/gate-webhook.sh` ‏אינו קיים בו.)
> **‏פקודת-המשימה**: `plans/missions/d1-migration-dedup.md` — ‏קרא אותה, ‏היא הגבולות.

## ‏מה השתנה ב-r2 (‏למי שקרא את r1)

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🔴 1 — ‏הפרדיקט החדש בולע הודעות ימות ‏אמיתיות | **‏הפרדיקט עבר ל-`insertMessage` (‏יחיד) ‏בלבד.** `insertMessages` (‏רבים) — ‏מסלול ימות — ‏נשאר **‏בדיוק כפי שהוא**. ‏ראה Commit 3. ‏זה מבטל גם את ‏ממצאים 7 ‏ו-8. |
| 🔴 2 — ‏אימות Commit 0 ‏לא יכול להיכשל ב-worktree ‏נקי | **‏אימות חדש** ‏שנמדד ‏אדום-לפני/‏ירוק-אחרי ב-worktree ‏נקי: `d1 execute --file` ×2. ‏העובדה על `migrations apply` ‏סומנה ‏במפורש כ**‏עשן**, ‏לא כשער. |
| 🔴 3 — ‏מקרים 2-6 ‏לא נוגעים בפרדיקט של D1 | **‏מקור-אמת יחיד** (`DEDUP_COLUMNS`) ‏שממנו נבנים ‏גם ה-SQL ‏וגם ההשוואה ב-MockDB, **+ ‏3 ‏שורות-שער חדשות** (5-7) ‏שבודקות `source`/`destination`/`message` ‏דרך HTTP ‏מול D1 ‏האמיתי, **+ ‏2 ‏מוטציות** ‏ב-DoD. |
| 🟡 4-9, 🟢 10-13 | ‏כולם תוקנו במקומם. ‏פרטים בגוף. |

## ‏מה השתנה ב-r3 (‏אחרי סבב אביגיל ‏שני)

‏אביגיל ‏סגרה ‏את 🔴 1 ‏ו-🔴 2 ‏של r1 ‏("properly dead", ‏עם מדידה חוזרת של ‏עובדות 15-18 ‏על
‏ארבעה state-ים נקיים). 🔴 3 ‏— ‏המנגנון נכון (`DEDUP_COLUMNS` ‏אכן מקור-אמת יחיד, ‏ה-SQL ‏רץ
‏על מנוע D1) — ‏אבל **‏המספרים ‏שתליתי בשורות-השער 6-7 ‏היו שגויים**, ‏והתיקון-של-התיקון הוליד 🔴 ‏חדש.

| ‏ממצא r2 | ‏מה תוקן |
|---|---|
| 🔴 1 — ‏שורות-שער 6-7 ‏סופרות `rows(T)` ‏**‏מצטבר** ⇒ ‏שלוש תוצאות מוצהרות שגויות | **‏כל שורת-מטריצה קיבלה ‏טקסט-probe ‏משלה** ⇒ ‏כל שורה היא ‏תצפית ‏עצמאית. ‏המטריצה ‏חושבה מחדש ‏מול ‏כל מוטציה (‏עובדה 20) ‏ולא נוסחה מחדש |
| 🟡 2 — `let result: Record<string, unknown>` ‏אינו מתקמפל (3× TS2322) | ‏הוחלף בטיפוס ‏מדויק; ‏אומת `tsc --strict --noEmit` exit 0 |
| 🟡 3 — `.worktrees/` ‏ב-`.gitignore` ‏אך ‏**‏לא מקומט** | ‏מקומט לענף-ההרצה ‏יחד עם הבריף, ‏לפני dispatch |
| 🟡 4 — `T2` ‏עלול לשרוד את ה-cleanup | ‏**‏כל** ‏טקסטי ה-probe ‏מתחילים ב-`gate probe ` — ‏מפורטים במפורש |
| 🟡 5 — §5ב ‏לא מצהיר על ‏שארית-התכן ‏המקובלת | ‏נוסף במפורש ל-§5ב |
| 🟡 6 — ‏אין קוד-חלופה ל-`MockDB.insertMessages` | ‏נכתב במלואו |
| 🟢 7-10 | ‏תוקנו במקומם |

## ‏מה השתנה ב-r4 (‏אחרי סבב אביגיל ‏שלישי)

‏אביגיל אישרה ש-**‏עובדה 20 ‏נכונה ‏בכל עמודה** (‏היא חישבה את ‏שש המוטציות ‏מאפס ‏לפני שקראה
‏את המספרים שלי) ‏ושתשעה מעשרת תיקוני r2 ‏אמיתיים-בקוד. ‏שני ה-🔴 ‏שנותרו היו **‏מכניים**:

| ‏ממצא r3 | ‏מה תוקן |
|---|---|
| 🔴 1 — **‏נוסחת המעבר** ‏של השער עדיין נשאה את המספרים ‏המצטברים ‏מ-r2 (`rows(T)=2`, `rows(T)=3`), ‏בסתירה לטבלה ‏שלוש שורות מעליה ⇒ ‏שער שנכתב ממנה ‏**‏לא יכול להגיע ל-PASS** | ‏עדכנתי את הטבלה ‏ושכחתי את השורה התפעולית. ‏הנוסחה נכתבה מחדש ‏כבלוק מפורש, ‏עם ספירה ‏לפי טקסט ‏לכל שורה |
| 🔴 2 — `mock.ts` ‏מייבא `'./dedup'` ‏**‏בלי סיומת** ⇒ `ERR_MODULE_NOT_FOUND` ‏ב-Node 22 ‏ו-25, ‏וכל 8 ‏הטסטים מתים לפני האסרשן הראשון | ‏סיומת `.ts` ‏בכל ‏גרף-היבוא + ‏הכלל ‏ש-`dedup.ts` ‏חייב `import type` ‏בלבד ‏מ-`$lib`. ‏אומת ‏בשלושת הכלים (‏עובדה 22) |
| 🟡 3 — DoD #9 (badge) ‏נקרא FAIL ‏על build ‏תקין: ‏ריצת שער ירוקה משאירה 6 ‏שורות probe, ‏חמש מהן על ‏אותו יעד | ‏נוסף ‏שלב-ניקוי ‏ונוסחה ‏לפי-יעד |
| 🟢 4-8 | ‏"‏שישה"‏→"‏שבעה"‏ · ‏כותרת/Base ‏מעודכנים · ‏"3 ‏מוטציות"‏→4 · ‏"‏עצמאית לחלוטין"‏ ‏רוככה ל‏"‏ספירות בלתי-תלויות, ‏תנאים מוקדמים כן"‏ · ‏שורה 8 ‏נכנסה לנוסחת המעבר |

> ‏ההחלטה של §9 ‏ש"פ 1 (‏מפתח-תוכן ‏במקום `receive_date`) **‏עמדה בהתקפה** ‏ולא שונתה.
> ‏אביגיל: «I could not break it… Do not re-open it.»

---

## §0 — Pre-flight

### ‏תלויות

‏אין. `depends_on: []`.

### Worktree

```bash
cd /home/user/Projects/InboxSMS
git worktree add .worktrees/d1-migration-dedup -b slice/d1-migration-dedup integration/run-d1-migration-dedup
cd .worktrees/d1-migration-dedup

# ‏1. .env ‏אינו ב-git ⇒ ‏אינו קיים ב-worktree חדש. ‏השער לא יעבוד בלעדיו.
ln -s ../../.env .env          # ‏מאומת ‏ע"י אביגיל: ‏נפתר נכון, ‏ונשאר gitignored גם בתוך ה-worktree

# ‏2. node_modules — ‏חובה Node 22 (`.npmrc` ‏מכיל `engine-strict=true`)
eval "$(fnm env --shell bash)"; fnm use 22
npm install
```

> `.worktrees/` **‏מקומט ‏ב-`.gitignore`** ‏של ענף-ההרצה (‏מרדכי — r1 ‏ממצא 11, ‏קומט אחרי r2
> ‏ממצא 3 ‏שגילה שהוא היה ‏בעץ-העבודה ‏בלבד). ‏אין צורך להוסיף, ‏ואל תסיר.
>
> **‏סחיפה ידועה ‏שאינה שלך**: `package-lock.json` ‏מגיע ‏עם שינוי לא-מקומט ‏שקדם לסלייס
> (‏הוספת `baseline-browser-mapping` ‏ו-`caniuse-lite` ‏שכבר ב-`package.json`). ‏אם `npm install`
> ‏משנה אותו — ‏זו אותה התאמה, ‏לא שינוי שלך. ‏אל תתקן אותה ‏ואל תערבב אותה ‏בקומיטים של הסלייס.
>
> ⚠️ `.env` **‏מכיל אישורים אמיתיים של המשתמשת.** ‏אל תדפיס את תוכנו, ‏אל תעתיק ממנו ערכים
> ‏לקוד/‏לוגים/‏דוחות, ‏ואל תקמט אותו.
>
> ⚠️ ‏אם `npm install` ‏נכשל — ‏בדוק קודם שאתה על Node 22. ‏fallback ‏מותר:
> `ln -s ../../node_modules node_modules` (‏תעד כסטייה).

### ‏גרסת Node

‏ברירת המחדל במכונה: **Node 25.9.0**. `npm run build` (adapter-cloudflare) ‏נופל תחתיה.

```bash
eval "$(fnm env --shell bash)"; fnm use 22    # → v22.23.2
```

‏מאומת (‏גם ע"י אביגיל): `npm run check` ‏ו-`node --test` ‏עובדים ‏בשתי הגרסאות; `npm run build` ‏דורש 22.

### ‏איך להריץ

| ‏מה | ‏פקודה | ‏הערות |
|---|---|---|
| ‏שרת פיתוח | `npx vite dev --port 5273 --strictPort` | **‏מתוך ה-worktree.** ‏לא 5173 — ‏תפוס |
| ‏שער | `GATE_PORT=5273 ./dev/gate-webhook.sh` | ‏אחרי Commit 1 ‏הוא טוען `.env` ‏לבד |
| ‏מיגרציה מקומית | `npm run db:migrate:local` | ‏נוצר ב-Commit 0 |
| typecheck | `npm run check` | ‏בסיס נקי: **0 errors, 0 warnings** |
| ‏יוניט | `npm run test:unit` | ‏נוצר ב-Commit 3 |
| ‏שאילתת D1 | `npx wrangler d1 execute sms-inbox-db --local --command="..."` | **‏רק `--local`** |

### ‏פורטים ותהליכים — ‏גבול קשיח

| ‏פורט | ‏מי | ‏מה מותר |
|---|---|---|
| 4000 | ‏תהליך `bun` ‏של סוכן אחר | **‏לא לגעת. ‏לא להרוג. ‏לא לתפוס.** |
| 4212 | ‏תהליך `bun` ‏אחר. ‏**‏גם הערך של `$PORT` ‏בסביבה** | ‏לא לגעת |
| 5173 | `vite dev` ‏של המשתמשת (PID ‏שאינו שלך) | ‏לא להרוג. ‏אל תשתמש בו |
| **5273** | ‏פנוי — **‏שלך** | ‏השקה והריגה של ה-PID שלך בלבד |

> ❌ **`pkill` / `killall` ‏אסורים לחלוטין.** ‏שמור PID ‏בהשקה והרוג רק אותו.
> ❌ `$PORT` = `4212` ‏בסביבה. ‏השער משתמש ב-`GATE_PORT` ‏בדיוק בגלל זה. **‏אל תחזיר ל-`PORT`.**

### ‏אילוצים בלתי-ניתנים למשא-ומתן (‏פקודת-המשימה §3)

1. **‏אין `--remote`.** ‏אף פקודת `wrangler` ‏שנוגעת בייצור.
2. **‏אין שליחת SMS** ‏ואין קריאות-כתיבה לספקים.
3. `UNIQUE(source, receive_date, provider)` **‏נשאר בסכימה.** ‏אל תשנה, ‏אל תמחק, ‏אל תוסיף UNIQUE ‏אחר.

### Reading list

**must-read**: `plans/missions/d1-migration-dedup.md` · `dev/gate-webhook.sh` ·
`src/lib/server/providers/zadarma.ts` · `src/routes/api/webhook/[provider]/+server.ts` ·
`src/lib/server/db/{d1,mock,index,types}.ts` · `migrations/0001_create_messages.sql`

**reference**: `src/lib/server/sms-service.ts:41-62` (‏מסלול ימות) ·
`src/lib/components/Message.svelte:32` ‏ו-`MessageList.svelte:110` (‏צרכני `receive_date`) ·
`dev/verify-signature.ts` (payload ‏אמיתי שנלכד)

### ‏מקורות חיצוניים — ‏עיגון

| ‏מקור | ‏מה נבדק | ‏מסקנה מחייבת-עיצוב |
|---|---|---|
| `https://zadarma.com/en/support/api/` | ‏תיעוד webhook ‏של SMS ‏נכנס | **‏לא נמצא.** ‏הדף מתעד `notify_start/answer/end/record/ivr` ‏ומזכיר `sms` ‏כ-hook ‏שניתן להפעיל; ‏מבנה ה-payload ‏אינו נגיש משם |
| `https://zadarma.com/en/support/instructions/notification-of-incoming-sms/` | ‏אותו דבר | ‏דף ניווט, ‏אין מפרט |
| `dev/verify-signature.ts` — ‏קבוע `result` (‏grep anchor: `caller_did`; **‏שורה 10**) | payload ‏**‏אמיתי שנלכד** ‏עם חתימה אמיתית | `{"caller_did":"972559661922","caller_id":"972515195300","text":"Test 17"}` — **‏שלושה שדות. ‏אין שדה תאריך.** |

> 🔴 **‏המסקנה המחייבת**: ‏אין ראיה שזדרמה שולחת חותמת-זמן של ההודעה. **‏אסור להניח שיש.**
> ‏אביגיל הוסיפה ראיה מחזקת: ‏החתימה היא HMAC-SHA1 ‏על `result`, ‏ולכן מסירה חוזרת של אותה
> ‏הודעה ‏זהה ‏בית-בית ‏**‏כולל החתימה** ⇒ ‏המזהה היציב היחיד שזדרמה מציעה ‏הוא נגזר-תוכן.
> ‏ראה §9 ‏ש"פ 1.

---

## §0.5 — ‏עובדות מעוגנות

> ‏כל שורה הורצה במכונה הזאת ב-2026-08-20 ‏על `d1a777f`. **‏אביגיל שחזרה 12 ‏מ-14 ‏מהן ‏מילולית**
> (‏שתיים דורשות כתיבה לריפו). ‏שורות 15-18 ‏נוספו ב-r2 ‏ונמדדו ב-worktree **‏נקי**.

| # | ‏טענה | ‏הפקודה | ‏הפלט |
|---|---|---|---|
| 1 | ‏השער אדום — ‏על **‏שורה 3 ‏בלבד** | ‏השער מול `vite dev` ‏משלו | `POST #1 → 200` · `rows → 1` · `POST #2 → 200 · rows → 2` · `GATE: FAIL` |
| 2 | ‏הכפילות אמיתית | ‏הנ"ל | `rows → 2` |
| 3 | `0001` ‏נופלת בהרצה חוזרת **‏במצב שבו הטבלה נוצרה מחוץ למיגרציה** | `wrangler d1 migrations apply --local` ‏בעותק-העבודה הראשי | `❌` · `index idx_messages_receive_date already exists: SQLITE_ERROR` · exit 1 |
| 4 | ‏המיגרציה מעולם לא נרשמה שם | `SELECT * FROM d1_migrations` | `"results": []` |
| 5 | POST ‏שאינו form → 500 | `curl -X POST -H 'Content-Type: application/json' -d '{"x":1}'` | `HTTP 500` |
| 6 | POST ‏ריק → 500 | `curl -X POST` ‏בלי גוף | `HTTP 500` |
| 7 | `MockDB` ‏מכפיל | `node --test` ‏עם שתי הכנסות זהות | `AssertionError: 2 !== 1` |
| 8 | `vite dev` ‏ו-`wrangler --local` ‏חולקים sqlite ‏אחד | POST ‏דרך ה-webhook ‏ואז ספירה ב-wrangler | ‏הספירה עלתה ⇒ **‏השער יכול להוריק**. ‏אביגיל: ‏הלוג מדפיס `[db] DB: שימוש ב-Cloudflare D1` |
| 9 | ‏ה-SQL ‏של הדדופ עובד על מנוע D1 | ‏הרצה כפולה דרך wrangler | ‏ריצה 1 ‏הכניסה, ‏ריצה 2 ‏לא. ‏אביגיל: «‏the 10 `?` ‏and the 10 `.bind()` ‏arguments match exactly» |
| 10 | `npm run check` ‏נקי בבסיס | `npm run check` | `0 errors and 0 warnings` |
| 11 | Node ‏מריץ `.ts` ‏ב-`node --test` ‏ללא loader | `node --test "src/**/*.test.ts"` | `pass 1` — ‏ב-**‏שתי** ‏הגרסאות (22 ‏ו-25) |
| 12 | `svelte-check` ‏נופל על יבוא `.ts` | `npm run check` ‏עם `from './mock.ts'` | `found 1 error` |
| 13 | ‏עם `allowImportingTsExtensions` — ‏נקי | ‏הנ"ל + ‏הדגל | `0 errors and 0 warnings` |
| 14 | ‏קורא יחיד לכל מתודת webhook | `grep -rn 'handleEcho\|verifyWebhook\|parseWebhook' src` | ‏רק `+server.ts:30,35,45` |
| **15** | **‏ב-worktree ‏נקי — ‏המיגרציה ‏הלא-מתוקנת ‏עוברת** | `git worktree add /tmp/wt-probe` ‏ואז `d1 migrations apply --local` ×2 | ‏ריצה 1: `🚣 3 commands executed successfully · ✅` exit 0 · ‏ריצה 2: `✅ No migrations to apply!` exit 0 ⇒ **‏האימות הישן לא יכול היה להיכשל** |
| **16** | ‏אבל `d1 execute --file` ‏**‏כן** ‏נופל — ‏גם ב-worktree ‏נקי | `d1 execute --local --file=migrations/0001_...sql` ×2 (‏לא מתוקן) | ‏ריצה 1: `🚣 2 commands executed successfully` exit **0** · ‏ריצה 2: `index idx_messages_receive_date already exists: SQLITE_ERROR` exit **1** |
| **17** | ‏עם `IF NOT EXISTS` — ‏שתי הריצות עוברות | ‏אותו זוג, ‏אחרי התיקון, ‏על state ‏נקי | ‏שתיהן exit **0** |
| **18** | ‏ו-`migrations apply` ‏עדיין תקין על הקובץ המתוקן | `d1 migrations apply --local` ‏על state ‏נקי | `🚣 3 commands executed successfully · ✅` exit 0 |
| **19** | ‏מטריצת הדדופ — **‏כל 7 ‏המקרים** ‏מול ה-SQL ‏שנבנה מ-`DEDUP_COLUMNS` | ‏הרצה ישירה מול סכימת `0001` | 1:‏הוכנס · 1‏חוזר:‏נדחה · 2‏טקסט:‏הוכנס · 3‏שולח:‏הוכנס · 4‏יעד:‏הוכנס · 5‏ספק:‏הוכנס · 6‏מחוץ-לחלון:‏הוכנס · ‏סה"כ 6 ‏שורות |
| **20** | **‏רצף שורות-השער ‏החדש ‏מול ‏כל ‏מוטציה** — ‏עם טקסט-probe ‏נפרד לכל שורה | ‏סימולציה של ‏רצף ה-POSTים ‏מול סכימת `0001` | ‏**‏נכון**: ‏אין נפילות · **2‏א** (‏ללא פרדיקט): ‏נופלת **‏רק 3** · **2‏ב** (‏בלי `destination`): ‏רק **7** · **2‏ג** (‏בלי `source`): ‏רק **6** · **2‏ד** (‏בלי `message`): **5,6,7** · ‏בלי `provider`: **‏אף שורה** |
| **21** | ‏ה-guard ‏המוטיפס של `JSON.parse` ‏מתקמפל | `tsc --strict --noEmit` ‏על בלוק Commit 2 | exit **0** (‏עם `Record<string, unknown>` — **3× TS2322**) |
| **22** | ‏יבוא ‏**‏עם סיומת** `./dedup.ts` ‏עובד ‏בשלושת הכלים | `node --test` · `npm run check` · `npm run build` ‏עם `dedup.ts` ‏אמיתי ו-`mock.ts` ‏שמייבא אותו | `pass 1 fail 0` · `0 errors and 0 warnings` · **BUILD EXIT=0**. ‏(‏בלי הסיומת: `ERR_MODULE_NOT_FOUND` ‏ב-Node 22 ‏ו-25 — ‏מדידת אביגיל) |

> **‏קריאה נכונה של ‏עובדות 3 ‏מול 15**: ‏שתיהן אמת. ‏המיגרציה נופלת **‏רק** ‏כשהטבלה והאינדקס
> ‏נוצרו מחוץ ל-`d1_migrations` (‏מצב עותק-העבודה הראשי). ‏ב-worktree ‏נקי — ‏ובייצור, ‏שם
> `num_tables: 0` — ‏היא עוברת. ⇒ **‏תיקון `IF NOT EXISTS` ‏הוא היגיינה, ‏לא הוא זה שמתקן את
> ‏הייצור.** ‏מה שמתקן את הייצור הוא **‏הרצת** ‏המיגרציה — ‏פעולה של המשתמשת. ‏אל תנסח אחרת.

---

## §1 — ‏מטרה

‏הודעת SMS ‏שזדרמה שולחת ל-webhook ‏נשמרת ומופיעה בממשק; ‏מסירה חוזרת של אותה הודעה
‏**‏אינה** ‏יוצרת שורה שנייה ואינה מקפיצה את ה-badge ‏ל-2; ‏POST ‏שאינו form-encoded ‏מקבל
‏**400 ‏מנומק**, ‏ו-POST ‏שהוא form ‏אך תוכנו פגום ‏מקבל **200 ‏עם רישום ביומן** — ‏בשני המקרים
**‏לא 500**. ‏בסוף הסלייס יש **‏מנגנון מתועד ובר-הרצה-חוזרת** ‏שמבטיח שסכימת `messages` ‏קיימת,
‏כך שהרצתו בייצור (‏פעולה של המשתמשת) ‏היא צעד יחיד ובטוח.

> ‏הניסוח ‏"400 ‏לכל POST ‏פגום"‏ ‏שהיה ב-r1 ‏היה ‏שגוי (‏ממצא 6): ‏אביגיל מדדה ש-`-F result=notjson`
> ‏מחזיר 500 ‏גם אחרי Commit 2, ‏כי `JSON.parse` ‏ב-`zadarma.ts:156` ‏אינו מוגן. ‏שני המסלולים
> ‏מטופלים עכשיו — ‏אך ‏בקודים שונים, ‏ובמכוון. ‏ראה Commit 2.

---

## §2 — Scope

| ‏פיצ'ר | ‏כן/‏לא | ‏לאן |
|---|---|---|
| `0001` ‏idempotent + `npm run db:migrate:local` + ‏תיעוד README | ✅ | ‏הסלייס הזה |
| ‏הרצת המיגרציה **‏בייצור** (`--remote`) | ❌ | ‏פעולה של המשתמשת, ‏אחרי merge |
| ‏דדופ מבוסס-תוכן ב-**`insertMessage` (‏יחיד)** — ‏מסלול ה-webhook | ✅ | ‏הסלייס הזה |
| ‏שינוי התנהגות **`insertMessages` (‏רבים)** — ‏מסלול ‏ימות | ❌ | **‏אסור.** ‏נשאר כפי שהוא (‏ממצא 🔴 1) |
| ‏שינוי `UNIQUE(source, receive_date, provider)` | ❌ | ‏אסור — ‏פקודת-המשימה §3.3 |
| ‏עמודה / ‏אינדקס-ייחודי חדש | ❌ | ‏נמנע לחלוטין — §9 ‏ש"פ 1 |
| POST ‏שאינו form → 400 · form ‏עם `result` ‏פגום → 200 | ✅ | ‏הסלייס הזה |
| ‏ספקי webhook ‏נוספים | ❌ | ‏סלייס עתידי |
| ‏4 ‏משתני `.env.example` ‏החסרים | ✅ | ‏הסלייס הזה |
| ‏רוטציית אישורים | ❌ | ‏המשתמשת בלבד |
| `+page.server.ts:29-32` ‏מחזיר `authenticated:false` ‏על שגיאת DB | ❌ | ‏סלייס עתידי — §9 ‏ש"פ 3 |

---

## §3 — ‏דיאגרמה

```
   POST /api/webhook/zadarma                    ‏מסלול ‏ימות (‏רענון דף)
             │                                  refreshMessages()
             ▼                                          │
   ┌──────────────────────────┐                         │
   │ +server.ts  POST         │ ← ‏משתנה (C2)            │
   │  form = request          │                          │
   │    .formData() ─catch→400│ ← ❶ ‏באג 3               │
   └────────────┬─────────────┘                          │
                │ FormData (‏פרסור ‏אחד)                   │
     ┌──────────┼──────────┐                             │
     ▼          ▼          ▼                             │
 handleEcho verifyWebhook parseWebhook ← ‏חתימות משתנות   │
  (form)   (req,ip,form)   (form)         (C2)           │
                            │ JSON.parse ‏מוגן → null/200 │
                            ▼                             ▼
                   db.insertMessage()            db.insertMessages()
                   ‏יחיד — ‏מסירה בודדת            ‏רבים — ‏ייבוא-אצווה
                            │                             │
                            ▼                             ▼
        ┌───────────────────────────────┐   ┌────────────────────────────┐
        │ ❷ ‏דדופ מבוסס-תוכן + ‏חלון      │   │ `INSERT OR IGNORE` ‏בלבד    │
        │   INSERT OR IGNORE …           │   │ ‏ללא WHERE NOT EXISTS       │
        │   WHERE NOT EXISTS(…)          │   │ **‏לא נוגעים** — ‏ממצא 🔴 1  │
        │   ‏נבנה מ-DEDUP_COLUMNS         │   │ UNIQUE(...) ‏עושה את העבודה │
        └───────────────┬───────────────┘   └────────────────────────────┘
                        │
                        ▼
        ┌────────────────────────────────────────────┐
        │ db/dedup.ts ← ‏חדש (C3) — **‏מקור-אמת יחיד** │
        │  DEDUP_COLUMNS = ['provider','source',      │
        │                   'destination','message']  │
        │  ← ‏ממנו נבנים ‏גם ‏ה-WHERE ‏של D1 ‏וגם         │
        │    ‏ההשוואה של MockDB. ‏אין שכפול כלל.       │
        │  DEDUP_WINDOW_MS · dedupCutoff()            │
        └────────────────────────────────────────────┘

   ‏סכימה: migrations/0001 ← ❸ CREATE INDEX ‏ללא IF NOT EXISTS (C0, ‏היגיינה)
           UNIQUE(source, receive_date, provider) ← ‏נשאר. ‏לא נוגעים.
```

---

## §4 — Commits ‏בסדר

> ‏אחרי כל commit — ‏הרץ את ה-Verification ‏שלו ו**‏הדבק את הפלט** ‏ב-`docs/walkthrough.md`.
> ‏טענת-סטטוס בלי הפקודה שהפיקה אותה אינה נחשבת.

### Commit 0 — ‏מנגנון סכימה בר-הרצה-חוזרת (approach: **integration**)

> **‏נסח נכון**: ‏השינוי הזה ‏**‏אינו** ‏מה שמתקן את הייצור. ‏הוא הופך את `0001` ‏לבטוחה
> ‏להרצה חוזרת ‏גם על בסיס שהטבלה בו נוצרה מחוץ ל-`d1_migrations` (‏מצב אמיתי — ‏עובדה 3).
> ‏את הייצור מתקנת **‏הרצת** ‏המיגרציה, ‏ע"י המשתמשת.

**‏קבצים שמשתנים**:
- `migrations/0001_create_messages.sql` — ‏שורה אחרונה בלבד:
  `CREATE INDEX` → `CREATE INDEX IF NOT EXISTS` (grep anchor: `CREATE INDEX idx_messages_receive_date`,
  ‏מופע יחיד). `CREATE TABLE IF NOT EXISTS` ‏כבר תקין. `UNIQUE(...)` — ‏אל תיגע.
- `package.json` — script ‏אחד:
  `"db:migrate:local": "wrangler d1 migrations apply sms-inbox-db --local"`
  > ❌ **‏אל תוסיף script ‏שמריץ `--remote`** — ‏לא בשם אחר, ‏לא ‏"‏למשתמשת"‏. ‏פקודת-הייצור
  > ‏מתועדת ב-README ‏כטקסט בלבד, ‏כדי שאי-אפשר יהיה להריץ אותה בטעות מ-`npm run`.
- `README.md` — ‏סעיף `## מיגרציות D1` ‏אחרי `## הוראות הרצה`: ‏פקודת הפיתוח; ‏פקודת הייצור
  **‏כטקסט** ‏עם אזהרה שזו פעולת בעל-החשבון בלבד ‏ושסוכן אינו מריץ אותה; ‏והעובדה שהטבלה
  ‏אינה קיימת בייצור ‏נכון ל-2026-08-20.

**Verification** — ‏שתי פקודות, ‏ותפקידן שונה. **‏אל תבלבל ביניהן:**

```bash
# (‏א) ‏שער-אמת — ‏אדום לפני, ‏ירוק אחרי. ‏עוקף את d1_migrations ‏ולכן ‏באמת ‏מריץ פעמיים.
npx wrangler d1 execute sms-inbox-db --local --file=migrations/0001_create_messages.sql; echo "1st=$?"
npx wrangler d1 execute sms-inbox-db --local --file=migrations/0001_create_messages.sql; echo "2nd=$?"
#   ‏לפני התיקון:  1st=0 · 2nd=1 ‏עם `index ... already exists: SQLITE_ERROR`   (‏עובדה 16)
#   ‏אחרי התיקון:  1st=0 · 2nd=0                                              (‏עובדה 17)
#   ‏**‏הדבק את שתי הריצות, ‏לפני ואחרי.**

# (‏ב) ‏בדיקת-עשן ‏בלבד — ‏עוברת ‏גם לפני התיקון. ‏אינה ראיה לכלום.
npm run db:migrate:local && npm run db:migrate:local && echo "smoke ok"
npx wrangler d1 migrations list sms-inbox-db --local      # ‏צפוי: ‏אין ממתינות
```

> ⚠️ ‏**‏אל תדווח על (‏ב) ‏כאילו היא ראיה לתיקון.** ‏אביגיל מדדה ב-worktree ‏נקי שהמיגרציה
> ‏**‏הלא-מתוקנת** ‏עוברת בה פעמיים (‏עובדה 15). ‏זה בדיוק הכשל שהיא סימנה כ-🔴 2.
> ⚠️ ‏אם (‏א) ‏ירוקה **‏לפני** ‏שנגעת בקובץ — ‏עצור. ‏או שה-state ‏שלך אינו נקי, ‏או שמישהו כבר תיקן.

---

### Commit 1 — ‏הקשחת השער (approach: **manual**) — ‏עדיין אדום, ‏אבל אדום **‏מדויק**

> ‏אין כאן תיקון מוצר. ‏השער **‏חייב** ‏להישאר FAIL ‏בסוף ה-commit הזה.
> **‏הרחבה של `dev/gate-webhook.sh`, ‏לא כתיבה מחדש.**

**‏שמונה שינויים**:

1. **‏טעינת סוד — ‏מעוגן לשורש הריפו, ‏לא ל-CWD ‏ולא ל-`dev/`** (‏ממצא 4 — ‏אין `dev/.env`):
   ```bash
   ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
   [ -z "${ZADARMA_SECRET:-}" ] && [ -f "$ROOT/.env" ] && { set -a; . "$ROOT/.env"; set +a; }
   SECRET="${ZADARMA_SECRET:-test-secret}"
   ```
   > **‏למה**: ‏בלי הסוד האמיתי `verifySignature` ‏נכשל ⇒ ‏השער מקבל **401**, ‏לא 200, ‏ומאבחן
   > ‏באג לא-קיים. ‏אל תדפיס את הסוד — ‏לכל היותר את **‏אורכו**.
2. **‏הכנה דטרמיניסטית** ‏לפני שורה 1: ‏הרצת `npm run db:migrate:local`, ‏ואז מחיקת שורות-הבדיקה
   ‏בלבד: `DELETE FROM messages WHERE message LIKE 'gate probe%'`.
   ‏כישלון הכנה → `GATE: ERROR` ‏ו-`exit 2` (‏נבדל מ-FAIL).
3. **‏בדיקת השגה מוקדמת** (‏ממצא 5): ‏לפני שורה 1, `curl` ‏ל-`?zd_echo=ping`. ‏אם הקוד ‏`000`
   ‏או ריק (‏שרת לא זמין) → `GATE: ERROR` ‏ו-`exit 2`. **‏גם בתוך `post()`**: ‏כל קוד שאינו
   ‏שלוש ספרות, ‏או `000`, ‏הוא ERROR ‏ולא FAIL.
   > **‏למה**: ‏שרת שלא עלה מחזיר `000` ‏ונקרא כ"‏שורה 1 ‏נכשלה"‏ — ‏בדיוק ערבוב סביבה/‏מוצר
   > ‏שה-commit הזה נועד לחסל.
4. **‏ספירה ממוקדת**: `rows()` ‏מקבל **‏טקסט-probe ‏כארגומנט** ‏וסופר ‏רק אותו, ‏במקום
   `count(*)` ‏גלובלי. ‏**‏הטקסט מוטמע ‏במחרוזת ה-`--command` ‏עצמה:**
   ```bash
   rows() { npx wrangler d1 execute sms-inbox-db --local \
              --command="SELECT count(*) AS n FROM messages WHERE message = '$1'" --json ... }
   ```
   > 🔴 **‏אל תכתוב `WHERE message = ?`** (r4 ‏ממצא 1). ‏מדוד: `wrangler d1 execute --command`
   > ‏דוחה `?` ‏מילולי ב-**`Wrong number of parameter bindings for SQL query`** — ‏אין ל-`--command`
   > ‏ערוץ bindings. ‏ה-`rows()` ‏הקיים ‏בולע כל שגיאה ל-`ERR`, ‏כלומר ‏תקבל בדיוק את הסימפטום
   > ‏שפקודת-המשימה §8ב ‏מתעדת ‏כ"‏טבלה חסרה"‏ — ‏ותאבחן באג לא-קיים.
   > ‏טקסטי ה-probe ‏קבועים בסקריפט ‏ואינם מגיעים מקלט חיצוני, ‏ולכן ההטמעה בטוחה.
5. **‏ספירה גלובלית ל‏שורה 8**: `rows_total()` — `SELECT count(*) FROM messages` ‏ללא תנאי.
   ‏נדגמת **‏מיד לפני ‏ומיד אחרי** ‏ה-POST ‏של ‏שורה 8, ‏ושתי הדגימות חייבות להיות ‏שוות
   (r4 ‏ממצא 2). ‏זו הבדיקה ש`result` ‏פגום ‏לא ‏יצר שורה.
6. **‏שורה 4 — POST ‏שאינו form**: `-H 'Content-Type: application/json' -d '{"x":1}'` ⇒ **‏דרוש 400**.
7. **‏שורות 5-7 — ‏מטריצת הדדופ מול D1 ‏האמיתי** (r1 ‏ממצא 🔴 3).

   > 🔴 **‏זו הנקודה שאביגיל הפילה ב-r2. ‏קרא אותה עד הסוף לפני שאתה כותב שורת-שער.**
   > ‏בגרסה הקודמת ‏שורות 6-7 ‏ספרו `rows(T)` ‏**‏מצטבר** (2, ‏אחר כך 3). ‏מצטבר = ‏שלוש שורות
   > ‏שהן ‏תצפית ‏אחת ‏שנקראת שלוש פעמים: ‏כל מוטציה שמשנה הכנסה ‏מוקדמת ‏מזיזה את ‏כל הסכומים
   > ‏שאחריה. ‏זה שבר את ‏"‏רק שורה 3 ‏נופלת"‏ ‏של פקודת-המשימה §8ב.
   > **‏התיקון: ‏לכל שורת-מטריצה ‏טקסט-probe ‏משלה.** ‏ואז ‏**‏הספירות** ‏בלתי-תלויות — ‏מוטציה
   > ‏אינה מזיזה סכום של שורה אחרת. ‏(‏מדויק: ‏ה**‏תנאים המוקדמים** ‏כן תלויים — ‏כוחה של
   > ‏שורה 5 ‏נובע מכך ש‏שורות 1-3 ‏כבר הכניסו `(T,S1,D1)`. ‏על בסיס ‏ריק ‏שורה 5 ‏הייתה עוברת
   > ‏גם תחת מוטציה 2‏ד. ‏לכן ‏**‏אל תשנה את סדר השורות** ‏ואל תריץ אותן בנפרד.)

   **‏ארבעת טקסטי ה-probe — ‏כולם בקידומת `gate probe ` ‏כדי שה-cleanup ‏יתפוס את כולם**
   (r2 ‏ממצא 4). ‏שני שולחים `S1`/`S2` ‏ושני יעדים `D1`/`D2`:

   | ‏טקסט | ‏משמש ב | ‏מה נשלח |
   |---|---|---|
   | `T`  = `gate probe 445566` | ‏שורות 1-3 | `(T,S1,D1)` ‏פעמיים |
   | `T2` = `gate probe text-b` | ‏שורה 5 | `(T2,S1,D1)` ‏**‏פעם אחת** |
   | `T3` = `gate probe src-c`  | ‏שורה 6 | `(T3,S1,D1)` ‏ואז `(T3,S2,D1)` |
   | `T4` = `gate probe dst-d`  | ‏שורה 7 | `(T4,S1,D1)` ‏ואז `(T4,S1,D2)` |

   | ‏שורה | ‏דרישה | ‏מה זה מוכיח |
   |---|---|---|
   | 5 | `rows(T2) = 1` | `message` ‏משתתף בפרדיקט — ‏אחרת `T2` ‏היה נבלע ע"י שורת `T` ‏שכבר קיימת עם ‏אותם `S1,D1` |
   | 6 | `rows(T3) = 2` | `source` ‏משתתף — ‏אחרת ‏המסירה השנייה הייתה נבלעת |
   | 7 | `rows(T4) = 2` | `destination` ‏משתתף — ‏כנ"ל |

   ‏**‏זה הכיסוי היחיד שיש למקרים 2-4 ‏מול D1 ‏האמיתי** — ‏טסטי היחידה רצים על `MockDB` ‏בלבד.
   ‏המטריצה הזאת ‏הורצה ‏מול ‏הסכימה האמיתית תחת ‏כל ‏המוטציות (‏עובדה 20) — ‏המספרים ‏נמדדו, ‏לא ‏נוחשו.
8. **‏שורה 8 — form ‏עם `result` ‏פגום**: `-F event=SMS -F result=notjson` ⇒ **‏דרוש 200**
   (‏ולא 500), ‏ובלי שורה חדשה בבסיס.

**‏נוסחת המעבר — ‏זו השורה שממנה כותבים את תנאי ה-`exit`. ‏כל ספירה היא ‏לפי ‏טקסט ‏משלה:**

```
GATE: PASS  ⇔  C1=200 ∧ rows(T)=1        # ‏שורות 1-2
            ∧  C2=200 ∧ rows(T)=1        # ‏שורה 3 — ‏מסירה חוזרת ‏לא ‏הוסיפה
            ∧  C_json=400                # ‏שורה 4
            ∧  rows(T2)=1                # ‏שורה 5 — message
            ∧  rows(T3)=2                # ‏שורה 6 — source
            ∧  rows(T4)=2                # ‏שורה 7 — destination
            ∧  C_notjson=200 ∧ rows_total_after = rows_total_before   # ‏שורה 8 (‏ראה סעיף 5)
```

> 🔴 **‏זה היה ה-blocker של r3.** ‏בגרסה קודמת הנוסחה עדיין נשאה
> `6:rows(T)=2 ∧ 7:rows(T)=3` — ‏המספרים ‏המצטברים ‏הישנים, ‏בסתירה לטבלה ‏שלוש שורות מעליה.
> ‏תחת עיצוב ה-probe ‏הנוכחי `rows(T)` ‏הוא 1 ‏מ‏שורה 3 ‏והלאה, ‏ולכן שער שנכתב מהשורה ההיא
> **‏לעולם לא יגיע ל-PASS**. ‏אם משהו בשער שאתה כותב סופר `rows(T)` ‏בשורות 6-7 — ‏זה הבאג.
> ‏ושים לב: ‏שורה 8 ‏דורשת **‏גם** ‏שלא נוספה שורה (r3 ‏ממצא 8) — ‏לא רק את קוד ה-200.

> ❌ ‏אל תחזיר `GATE_PORT` ‏ל-`PORT`. ❌ ‏אל תרכך דרישה כדי ‏"‏להוריק"‏.

**Verification**:
```bash
npx vite dev --port 5273 --strictPort & GATE_PID=$!   # ‏שמור PID. ‏רק אותו תהרוג.
GATE_PORT=5273 ./dev/gate-webhook.sh ; echo "exit=$?"
```
‏**‏צפוי בסוף Commit 1** (‏נמדד, ‏עובדה 20, ‏עמודת ‏"‏ללא פרדיקט"‏):
‏שורות 1,2 ✅ · ‏שורה 3 ❌ (`rows(T) → 2`) · ‏שורה 4 ❌ (500) ·
‏שורות 5,6,7 ✅ — ‏הן עוברות ‏גם בלי דדופ, ‏כי תפקידן לשמור מפני **‏דדופ-יתר**, ‏לא מפני חוסר-דדופ ·
‏שורה 8 ❌ (500) · `GATE: FAIL`, exit 1. **‏הדבק את הפלט.**

> ‏אם ‏שורה 6 ‏או 7 ‏אדומה כאן — ‏**‏עצור**. ‏זה אומר שהשער שכתבת סופר ‏מצטבר ‏ולא לפי טקסט,
> ‏כלומר החזרת בדיוק את הבאג ש-r3 ‏תיקן.

---

### Commit 2 — POST ‏פגום ‏אינו 500 (approach: **integration**)

**`src/lib/server/providers/types.ts`** — ‏החוזה מקבל `FormData` ‏מפורסר:
```ts
export interface WebhookProvider extends SmsProvider {
    verifyWebhook(request: Request, clientIP: string, form: FormData): Promise<boolean>;
    parseWebhook(form: FormData): Promise<Message | null>;
    handleEcho(form: FormData): Promise<Response | null>;
}
```
> `verifyWebhook` **‏משאיר** ‏את `request` — ‏אביגיל אימתה שהוא באמת צריך אותו
> (`headers.get('X-Forwarded-For')`:99, `headers.get('Signature')`:112).

**`src/routes/api/webhook/[provider]/+server.ts`** — ‏ב-`POST`, ‏אחרי בדיקת `provider`, ‏לפני `handleEcho`:
```ts
let form: FormData;
try {
    form = await request.formData();
} catch {
    apiLogger.warn({ provider: params.provider, contentType: request.headers.get('content-type') },
        'webhook: ‏גוף הבקשה אינו form-encoded');
    return new Response('Bad Request: expected form-encoded body', { status: 400 });
}
```
‏ואז `handleEcho(form)` · `verifyWebhook(request, clientIP, form)` · `parseWebhook(form)`.

**`src/lib/server/providers/zadarma.ts`**:
- ‏שלוש המתודות משתמשות ב-`form` ‏שהתקבל. **‏מוחקים את שלוש הקריאות** `await request.clone().formData()`
  (grep anchor: `request.clone().formData()` — ‏אביגיל אימתה: ‏בדיוק 3 ‏מופעים, ‏שורות 88, 110, 128).
- **‏מגנים על `JSON.parse`** (‏ממצא 6; grep anchor: `JSON.parse(resultRaw)`):
  ```ts
  let result: { text?: string; caller_id?: string; caller_did?: string };
  try {
      result = JSON.parse(resultRaw);
  } catch (error) {
      apiLogger.warn('Zadarma: ‏שדה result ‏אינו JSON ‏תקין');
      await logError(error);
      return null;              // → ‏ה-route ‏מחזיר 200, ‏לא 500
  }
  ```
  > ⚠️ **‏הטיפוס אינו קישוט** (r2 ‏ממצא 2). ‏עם `Record<string, unknown>` ‏הביטוי `result.text || ''`
  > ‏מתרחב ל-`{} | string` ‏ו-`npm run check` ‏נופל ב-**3× TS2322** ‏על ה-`Message` ‏המוחזר —
  > ‏היום הקובץ מתקמפל ‏רק ‏כי `JSON.parse` ‏מחזיר `any` ‏משתמע. ‏הטיפוס שלמעלה ‏אומת:
  > `tsc --strict --noEmit` → **exit 0**.
  > **‏למה 200 ‏ולא 400 ‏כאן**: ‏הבקשה ‏עברה ‏אימות IP ‏וחתימה, ‏אבל אין בה הודעה לשמור — ‏בדיוק
  > ‏כמו הענף הקיים ‏"`event` ‏שאינו SMS"‏ (`+server.ts:46-49`). 200 ‏גם מונע ‏ניסיונות-חוזרים
  > ‏אינסופיים של זדרמה על payload ‏שלעולם לא ייקלט. **‏העיקר: ‏לא 500.**

> ⚠️ **‏אל תוסיף `request.clone()` ‏חדש.** ‏אחרי `await request.formData()` ‏ב-route ‏הגוף נצרך.
> ‏אביגיל אימתה שאין צרכן-גוף שני בקוד. ‏אחרי Commit 2, `grep -c 'request.clone()' src/lib/server/providers/zadarma.ts` ‏חייב להחזיר **0**.
> ⚠️ `headers` ‏ב-`parseWebhook:130` ‏משמש ‏רק ‏בתוך `logError` — ‏הסר אותו מהלוג. **‏אל תשאיר משתנה מת** (`npm run check` ‏יתפוס).
> ⚠️ ‏`handleEcho` ‏שמאבד את `request` **‏אינו** ‏שובר את `zd_echo` — ‏אביגיל אימתה חי:
> `GET ?zd_echo=abc` → 200 `abc` (‏נשרת ע"י ה-route ‏עצמו, `+server.ts:13-17`), `POST -F zd_echo=abc` → 200 `abc`.

**Verification**:
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST -H 'Content-Type: application/json' -d '{"x":1}' \
     http://localhost:5273/api/webhook/zadarma                       # ‏דרוש 400
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:5273/api/webhook/zadarma   # ‏דרוש 400
curl -s -o /dev/null -w "%{http_code}\n" -X POST -F event=SMS -F result=notjson \
     http://localhost:5273/api/webhook/zadarma                       # ‏דרוש 200 (‏היה 500)
curl -s -w "%{http_code}\n" "http://localhost:5273/api/webhook/zadarma?zd_echo=abc"  # ‏רגרסיה: abc + 200
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:5273/api/webhook/nosuch  # ‏רגרסיה: 404
npm run check                                                        # ‏דרוש 0 errors
GATE_PORT=5273 ./dev/gate-webhook.sh    # ‏שורות 4 ‏ו-8 ‏ירוקות; ‏שורה 3 ‏עדיין אדומה
```

---

### Commit 3 — ‏דדופ מבוסס-תוכן, **‏במסלול ה-webhook ‏בלבד** (approach: **tdd**) — ‏לב הסלייס

> **‏כתוב את הטסטים קודם.** ‏עובדה 7 ‏מוכיחה שהם נופלים על הקוד הקיים.

**‏קובץ חדש — `src/lib/server/db/dedup.ts`** — ‏**‏מקור-האמת היחיד** ‏לכלל ההתאמה (‏ממצא 🔴 3):
```ts
import type { Message } from '$lib/types';

/**
 * ‏חלון הדדופ. ‏מסירה חוזרת של זדרמה מגיעה תוך שניות-דקות;
 * ‏הודעה זהה כעבור שעה היא הודעה אמיתית, ‏לא כפילות.
 */
export const DEDUP_WINDOW_MS = 10 * 60 * 1000;

/**
 * ‏העמודות שמגדירות ‏זהות ‏של הודעה.
 * ‏**‏מכאן ‏נבנים ‏גם ‏ה-WHERE ‏של D1 ‏וגם ההשוואה של MockDB** — ‏אין שכפול של הכלל.
 * ‏שינוי כאן משנה את שני המימושים ‏יחד. ‏קבוע ‏בזמן-קומפילציה — ‏לא מגיע מקלט משתמש.
 */
export const DEDUP_COLUMNS = ['provider', 'source', 'destination', 'message'] as const;

export type DedupTuple = Record<(typeof DEDUP_COLUMNS)[number], string>;

export function dedupTuple(m: Message, provider: string): DedupTuple {
    return { provider, source: m.source, destination: m.destination, message: m.message };
}

/** ‏גבול-תחתון להשוואה לקסיקוגרפית מול `receive_date` ‏בפורמט ISO. */
export function dedupCutoff(now: Date = new Date()): string {
    return new Date(now.getTime() - DEDUP_WINDOW_MS).toISOString();
}
```

**`src/lib/server/db/d1.ts`**:
- `constructor(private db: D1Database)` → **‏שדה מפורש** (‏ממצא 13 — parameter property ‏נדחית
  ‏ע"י type-stripping ‏של Node ‏וחוסמת `d1.test.ts` ‏עתידי):
  ```ts
  private db: D1Database;
  constructor(db: D1Database) { this.db = db; }
  ```
- ‏היבוא מ-`dedup` **‏עם סיומת**: `import { DEDUP_COLUMNS, dedupCutoff, dedupTuple } from './dedup.ts';`
  ‏(‏אותו כלל כמו ב-`mock.ts` ‏ובקובץ הטסט — ‏ראה ההערה שם. ‏r4 ‏ממצא 6.)
- **`insertMessage` (‏יחיד) ‏בלבד** ‏מקבל את הפרדיקט. ‏ה-SQL ‏**‏נבנה** ‏מ-`DEDUP_COLUMNS`:
  ```ts
  const where = DEDUP_COLUMNS.map((c) => `${c} = ?`).join(' AND ');
  const sql =
      'INSERT OR IGNORE INTO messages (message, source, destination, receive_date, provider) ' +
      'SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (' +
      `SELECT 1 FROM messages WHERE ${where} AND receive_date >= ?)`;
  const t = dedupTuple(message, provider);
  await this.db.prepare(sql)
      .bind(message.message, message.source, message.destination, message.receive_date, provider,
            ...DEDUP_COLUMNS.map((c) => t[c]), dedupCutoff())
      .run();
  ```
  ‏ה-SQL ‏שנוצר ‏מכך ‏הורץ ‏על מנוע D1 ‏ועל sqlite; ‏כל 7 ‏המקרים אומתו (‏עובדה 19).
- **`insertMessages` (‏רבים) — ‏אל תיגע בו.** ‏נשאר `INSERT OR IGNORE` ‏פשוט, ‏כפי שהוא היום.

> 🔴 **‏זה ‏ממצא 🔴 1 ‏של אביגיל, ‏והוא החשוב ביותר ב-r2.** `insertMessages` ‏הוא **‏מסלול ‏ימות**
> (`sms-service.ts:50` ← `refreshMessages`). ‏ימות **‏כן** ‏מספק תאריך אמיתי לכל הודעה, ‏ולכן
> `UNIQUE(source, receive_date, provider)` ‏כבר עושה שם את העבודה נכון. ‏הוספת פרדיקט-תוכן שם
> ‏הייתה **‏בולעת שתי הודעות ‏שונות-באמת** ‏עם אותו טקסט/‏שולח/‏יעד בתוך 10 ‏דקות — ‏אובדן מידע
> ‏שקט בייצור, ‏שאף בדיקה בבריף לא הייתה רואה. §2 ‏אומר על המסלול הזה ‏"‏לא נוגעים"‏.
> ‏**‏מאומת**: `insertMessage` ‏נקרא ‏רק ‏מ-`+server.ts:53` (‏ה-webhook), `insertMessages` ‏רק ‏מ-`sms-service.ts:50`.
>
> ‏נגזרת: ‏הפרדיקט אינו נמצא יותר בתוך `batch()` ⇒ ‏שאלת ‏"‏האם D1 ‏חושף ‏הכנסה של משפט ‏n ‏ל-n+1"‏
> (‏ממצא 7) ‏ושאלת `meta.changes` ‏על INSERT…SELECT ‏אפסי (‏ממצא 8) — ‏**‏שתיהן אינן רלוונטיות עוד**.
> ‏חוזה ההחזרה `Promise<number>` ‏של `insertMessages` ‏נשאר ‏בדיוק כשהיה.

**`src/lib/server/db/mock.ts`** — ‏הקובץ במלואו (r2 ‏ממצאים 6, 7, 8: ‏ב-r2 ‏נתתי הוראות-הסרה
‏בלי קוד-חלופה, ‏ונשאר כלל-התאמה שני ‏אלמוני. ‏הנה המימוש המלא):
```ts
import type { Message, StoredMessage } from '$lib/types';
import type { MessageStore } from './types';
import { DEDUP_COLUMNS, dedupCutoff, dedupTuple } from './dedup.ts';   // ← ‏סיומת ‏חובה

export class MockDB implements MessageStore {
    private messages: StoredMessage[] = [];
    private nextId = 1;

    async getAllMessages(): Promise<StoredMessage[]> {
        return [...this.messages].sort((a, b) => b.receive_date.localeCompare(a.receive_date));
    }

    /** ‏מקבילה ל-`UNIQUE(source, receive_date, provider)` ‏שב-D1. ‏חל על ‏שני ‏המסלולים. */
    private violatesUnique(m: Message, provider: string): boolean {
        return this.messages.some(
            (x) => x.source === m.source && x.receive_date === m.receive_date && x.provider === provider
        );
    }

    private push(m: Message, provider: string): void {
        this.messages.push({ ...m, id: this.nextId++, provider, created_at: new Date().toISOString() });
    }

    /** ‏מסירה בודדת (webhook) — ‏דדופ ‏מבוסס-תוכן ‏בתוך חלון, ‏**‏בנוסף** ‏ל-UNIQUE. */
    async insertMessage(message: Message, provider: string): Promise<void> {
        if (this.violatesUnique(message, provider)) return;
        const t = dedupTuple(message, provider);
        const cutoff = dedupCutoff();
        const dup = this.messages.some(
            (m) =>
                DEDUP_COLUMNS.every((c) => dedupTuple(m, m.provider)[c] === t[c]) &&
                m.receive_date >= cutoff
        );
        if (dup) return;
        this.push(message, provider);
    }

    /** ‏ייבוא-אצווה (‏ימות) — **‏רק** ‏סמנטיקת UNIQUE. ‏אין דדופ-תוכן. ‏זו הדרישה. */
    async insertMessages(messages: Message[], provider: string): Promise<number> {
        let inserted = 0;
        for (const msg of messages) {
            if (this.violatesUnique(msg, provider)) continue;
            this.push(msg, provider);
            inserted++;
        }
        return inserted;
    }
}
```
> 🔴 **‏הסיומת `.ts` ‏ביבוא ‏אינה קוסמטית** (r3 ‏ממצא 🔴 2). ‏אביגיל מדדה: ‏עם `from './dedup'`
> ‏(‏בלי סיומת) ‏`node --test` ‏נופל ב-**`ERR_MODULE_NOT_FOUND`** ‏על **‏שתי** ‏גרסאות Node
> (22.23.2 ‏ו-25.9.0), ‏ו**‏כל 8 ‏מקרי-החובה מתים לפני האסרשן הראשון**. ‏ה-runtime ‏של Node ‏אינו
> ‏מרחיב סיומות. ‏אותו כלל ‏חל ‏על ‏`d1.ts` ‏(‏לעקביות) ‏ועל ‏קובץ הטסט.
> **‏מאומת בשלושת הכלים ‏יחד** ‏עם הסיומת: `node --test` ‏עובר · `npm run check` = 0 errors ·
> `npm run build` = exit 0 (‏עובדה 22).
>
> ⚠️ ‏מסיבה זהה, `dedup.ts` **‏חייב** ‏לייבא את `Message` ‏כ-`import type` ‏בלבד. ‏יבוא-ערך
> ‏מ-`$lib/types` ‏היה שובר את `node --test` — ‏Node ‏אינו מכיר את ה-alias ‏של SvelteKit.
> ‏יבוא-טיפוס ‏נמחק ב-type-stripping ‏ולכן ‏אינו מגיע ל-runtime ‏כלל.
>
> ⚠️ `insertMessages` **‏אינו קורא ל-`insertMessage`** — ‏היום כן (`mock.ts:37`; ‏שורה 36 ‏היא
> ‏ה-`if`). ‏קריאה כזו הייתה מחדירה את דדופ-התוכן למסלול ימות — ‏בדיוק r1 ‏ממצא 🔴 1.
> ⚠️ `violatesUnique` ‏קיים ‏בשני ‏המסלולים ‏כדי ש-`MockDB` ‏ימשיך לדגמן את D1 ‏נאמנה
> (r2 ‏ממצא 8): ‏ב-D1 ‏ה-`INSERT OR IGNORE` ‏מעל `UNIQUE(source,receive_date,provider)` ‏חל תמיד.

**‏קובץ חדש — `src/lib/server/db/mock.test.ts`**. ‏מקרי-חובה:

| # | ‏מקרה | ‏דרך | ‏צפוי |
|---|---|---|---|
| 1 | ‏אותה הודעה פעמיים, `receive_date` ‏שונה בשנייה | `insertMessage` ×2 | 1 ‏שורה |
| 2 | ‏אותו שולח, ‏טקסט שונה | `insertMessage` ×2 | 2 |
| 3 | ‏אותו טקסט, ‏שולח שונה | `insertMessage` ×2 | 2 |
| 4 | ‏אותו טקסט, ‏יעד שונה | `insertMessage` ×2 | 2 |
| 5 | ‏אותו טקסט, ‏ספק שונה | `insertMessage` ×2 | 2 |
| 6 | ‏אותה הודעה **‏מחוץ לחלון** (‏שעה אחרי) | `insertMessage` ×2 | 2 |
| **7** | **‏אי-רגרסיה בימות**: ‏שתי הודעות ‏זהות ‏בטקסט/‏שולח/‏יעד, `receive_date` ‏שונה, ‏באותה שנייה | `insertMessages` ‏אחד | **2 ‏שורות** ‏ומחזיר **2** |
| **8** | `insertMessages` ‏עם ‏אותו `source+receive_date+provider` ‏פעמיים | `insertMessages` ‏אחד | 1 ‏שורה |

> ‏מקרה 7 ‏הוא **‏הטסט שתופס את ‏ממצא 🔴 1**. ‏אם הוא ירוק בטעות — ‏הפרדיקט דלף ל-`insertMessages`.
> ‏יבוא בטסט **‏עם סיומת**: `from './mock.ts'` (‏עובדה 11), ‏ולכן דרוש הדגל ב-tsconfig (‏עובדות 12/13).

**‏קבצים שמשתנים**:
- `tsconfig.json` — `"allowImportingTsExtensions": true` ‏ב-`compilerOptions`.
- `package.json` — `"test:unit": "node --test \"src/**/*.test.ts\""`.
  ‏מאומת תחת Node 22 ‏ו-25. ‏הגרשיים חיוניים — node ‏מרחיב את ה-glob, ‏לא ה-shell.
  (`playwright.config.ts:15` = `testDir: './tests'` ⇒ ‏אין התנגשות עם `npx playwright test`.)
- `src/lib/server/providers/zadarma.ts` — **‏מכשיר-גילוי, ‏שורה אחת**: ‏ב-`apiLogger.info` ‏שב-`parseWebhook:167`
  ‏הוסף `resultKeys: Object.keys(result)`.
  > **‏למה**: ‏אם זדרמה כן שולחת שדה-תאריך שלא ראינו, ‏ההודעה האמיתית הבאה תגלה אותו ביומן.
  > **‏שמות שדות בלבד — ‏לא ערכים** (‏תוכן הודעה = ‏מידע אישי).
  > `receive_date: new Date().toISOString()` **‏נשאר כפי שהוא** — §9 ‏ש"פ 1.

**Verification**:
```bash
npm run test:unit                        # ‏כל 8 ‏המקרים
npm run check                            # 0 errors
GATE_PORT=5273 ./dev/gate-webhook.sh     # ‏דרוש: GATE: PASS
```

---

### Commit 4 — `.env.example` + walkthrough (approach: **none**)

**`.env.example`** — ‏4 ‏המשתנים החסרים (‏אביגיל אימתה: ‏בדיוק אלה, ‏ו-`SMS_INBOX`/`VERCEL`
‏מסופקים ע"י הפלטפורמה ‏ולכן ‏בצדק אינם ברשימה). **‏ערכי-דמה בלבד — ‏אסור להעתיק מ-`.env`:**
```
# ‏ימות המשיח
YEMOT_API_KEY=your_yemot_api_key

# ‏זדרמה (webhook + API)
ZADARMA_KEY=your_zadarma_key
ZADARMA_SECRET=your_zadarma_secret
# ‏פיתוח מקומי: 127.0.0.1,::1 · ‏ייצור: ‏השאר ריק ‏לשימוש ב-IPs ‏של זדרמה
ZADARMA_ALLOWED_IPS=
```
**`docs/walkthrough.md`** — ‏רשומה חדשה בראש: ‏מה בוצע + ‏פלטי ה-Verification.
**‏§‏סטיות** ‏בבריף — ‏מלא אם סטית.

---

## §5 — DoD ‏בר-אימות

| # | ‏בדיקה | ‏איך | ‏קריטריון |
|---|---|---|---|
| 1 | ‏השער ירוק | `GATE_PORT=5273 ./dev/gate-webhook.sh` | `GATE: PASS`, exit 0, ‏כל 8 ‏השורות |
| 2‏א | **‏מוטציה: ‏ביטול הדדופ** | ‏החזר ב-`d1.ts` ‏ל-`INSERT OR IGNORE` ‏פשוט, ‏שער, ‏החזר | **‏רק שורה 3** ‏נופלת |
| 2‏ב | **‏מוטציה: ‏הסר `destination` ‏מ-`DEDUP_COLUMNS`** | ‏שער, ‏החזר | **‏רק שורה 7** ‏נופלת |
| 2‏ג | **‏מוטציה: ‏הסר `source` ‏מ-`DEDUP_COLUMNS`** | ‏שער, ‏החזר | **‏רק שורה 6** ‏נופלת |
| 2‏ד | **‏מוטציה: ‏הסר `message` ‏מ-`DEDUP_COLUMNS`** | ‏שער, ‏החזר | ‏שורות **5, 6, 7** ‏נופלות (‏שורה 5 ‏היא המפילה העיקרית) |
| 3 | ‏מיגרציה בת-הרצה-חוזרת | `d1 execute --local --file=migrations/0001_...` ×2 | ‏שתיהן exit 0 (‏לפני התיקון: ‏השנייה exit 1) |
| 4 | typecheck | `npm run check` | `0 errors and 0 warnings` |
| 5 | ‏יוניט | `npm run test:unit` | ‏כל 8 ‏המקרים |
| 6 | build | `fnm use 22 && npm run build` | exit 0 |
| 7 | ‏רגרסיה: echo ‏ו-404 | `GET ?zd_echo=abc` → 200 `abc` · `POST /nosuch` → 404 | ‏כנ"ל |
| 8 | **‏אי-רגרסיה בימות** | (‏א) `grep -c 'NOT EXISTS' src/lib/server/db/d1.ts` · (‏ב) ‏טסט 7 ‏ירוק | (‏א) ‏**‏בדיוק `1`** — ‏מופע יחיד, ‏ב-`insertMessage`. `2` ‏או יותר = ‏הפרדיקט דלף ל-`insertMessages` ⇒ ‏עצור · (‏ב) ‏ירוק |
| 9 | ‏פריוויו חי (UI) | **(‏א)** ‏נקה קודם: `DELETE FROM messages WHERE message LIKE 'gate probe%'` · **(‏ב)** ‏שלח ‏הודעה ‏אחת ‏פעמיים (‏אותו טקסט/‏שולח/‏יעד) · **(‏ג)** ‏התחבר ורענן | ‏ה-badge ‏של ‏אותו יעד = **1**, ‏לא 2, ‏וההודעה מופיעה ‏פעם אחת. ‏צילום מסך |
| 10 | ‏אין `--remote` ‏חדש בקוד | `if git diff integration/run-d1-migration-dedup...HEAD -- . ':(exclude)README.md' ':(exclude)docs/' \| grep -q -- '--remote'; then echo FAIL; else echo OK; fi` | `OK` ‏(‏אל תשתמש ב-`grep -c` ‏בשרשרת `&&` — ‏הוא ‏מדפיס `0` ‏אך ‏יוצא 1, r2 ‏ממצא 10) |
| 11 | ‏אין דליפת סוד | `git diff integration/run-d1-migration-dedup...HEAD` | ‏אין ערך מ-`.env`; `.env.example` ‏עם דמה בלבד |
| 12 | ‏אין צרכן-גוף שני | `grep -c 'request.clone()' src/lib/server/providers/zadarma.ts` | **`0`** |

---

## §5ב — ‏מה ה-DoD ‏הזה **‏אינו** ‏טוען 🔴

> ‏מפקודת-המשימה §8ד. **‏אליעזר וכלב: ‏אסור לנסח מסקנה שסותרת את הסעיף הזה.**

- ❌ ‏**‏לא נטען** ‏ששרשרת הספק האמיתית עובדת. ‏נבדק ב-2026-08-20: ‏ימות → `FORBIDDEN /
  API_KEY_ACL_REJECT` (‏מפתח מוגבל ל-IP); ‏זדרמה → `HTTP 401` (rotation). ‏האימות מגיע
  **‏עד גבול ה-webhook**, ‏עם חתימה שמחושבת מקומית.
- ❌ ‏**‏לא נטען** ‏שהייצור תוקן. ‏הרצת המיגרציה בייצור היא פעולה של המשתמשת, ‏אחרי merge.
  ‏גם ‏`IF NOT EXISTS` ‏אינו מתקן ייצור — ‏הוא היגיינה (‏עובדות 15-18).
- ❌ ‏**‏לא נטען** ‏ש-`MockDB` ‏מכוסה ע"י השער: `vite dev` ‏מספק `platform.env.SMS_DB` ⇒ ‏D1 ‏נבחר
  ‏תמיד (`db/index.ts:16`; ‏אביגיל אימתה בלוג). ‏הכיסוי היחיד של `MockDB` ‏הוא unit test.
- ❌ ‏**‏לא נטען** ‏שמקרים 5 (‏ספק שונה) ‏ו-6 (‏מחוץ לחלון) ‏נבדקו מול D1 ‏ברמת HTTP. ‏הם מכוסים
  ‏ב-unit test ‏על `MockDB` ‏ובעובדות 19-20 (‏הרצת ה-SQL ‏ישירות). ‏מקרים 2-4 **‏כן** ‏מכוסים מול
  D1 — ‏שורות-שער 5-7, ‏שלכל אחת מהן ‏טקסט-probe ‏משלה ‏ולכן ‏**‏ספירה** ‏בלתי-תלויה.
  ‏(‏ה**‏תנאים המוקדמים** ‏כן תלויים: ‏כוחה של ‏שורה 5 ‏נובע מכך ש‏שורות 1-3 ‏רצו לפניה.
  ‏אל תשנה את סדר השורות ‏ואל תריץ אותן בנפרד.)
- ❌ ‏**‏לא נטען** ‏שדדופ עובד מעבר לחלון של 10 ‏דקות. ‏מחוץ לחלון — ‏שתי שורות, ‏במכוון.
- 🔴 **‏שארית מקובלת ‏שמוצהרת מראש** (r2 ‏ממצא 5): ‏שתי הודעות זדרמה ‏**‏שונות-באמת** ‏עם ‏אותו
  ‏טקסט, ‏אותו שולח ‏ואותו יעד, ‏בתוך 10 ‏דקות — ‏**‏תיבלענה לשורה אחת**. ‏זו ‏אותה משפחת
  ‏false-positive ‏שנפסלה במסלול ‏ימות (r1 ‏ממצא 🔴 1), ‏ובמסלול ה-webhook ‏היא **‏מתקבלת ביודעין**:
  ‏זדרמה לא נותנת מזהה יציב אחר (§9 ‏ש"פ 1), ‏והחלופה — ‏אפס דדופ — ‏היא הבאג שהסלייס בא לתקן.
  **‏כלב/‏משתמשת: ‏זו התנהגות מתוכננת, ‏לא באג.** ‏החלון (10 ‏דק') ‏הוא הידית להקטין את השארית.
- ❌ ‏**‏לא נטען** ‏ש-`provider` ‏מכוסה ע"י השער. ‏נמדד (‏עובדה 20): ‏הסרת `provider`
  ‏מ-`DEDUP_COLUMNS` **‏אינה מפילה אף שורת-שער**, ‏כי ‏רק ‏זדרמה עוברת ב-webhook.
  ‏כיסויו היחיד הוא ‏טסט-היחידה 5 ‏על `MockDB`.
- ❌ ‏**‏לא נטען** ‏שמסלול ‏ימות שופר. ‏הוא ‏**‏לא נגע**, ‏וזו הדרישה.

---

## §6 — ‏סיכונים ‏ומיטיגציות

| # | ‏סיכון | ‏מקור | ‏מיטיגציה |
|---|---|---|---|
| 1 | ‏שער בלי `ZADARMA_SECRET` → 401, ‏מתפרש כבאג-רפאים | ‏מאומת | Commit 1 ‏טוען מ-`$ROOT/.env`. ‏בדוק `${#ZADARMA_SECRET}` ≠ 0 |
| 2 | `PORT=4212` ‏חוטף את השער | ‏נשרף בבניית השער | `GATE_PORT` ‏בלבד |
| 3 | `.env` ‏לא קיים ב-worktree | ‏gitignored | `ln -s ../../.env .env` |
| 4 | `npm install` ‏נופל תחת Node 25 | `.npmrc: engine-strict=true` | `fnm use 22` ‏לפני install |
| 5 | ‏הריגת תהליך של סוכן אחר | ‏מכונה משותפת | ‏רק PID ‏שהשקת. `pkill`/`killall` ‏אסורים |
| 6 | **‏דדופ-יתר בימות** — ‏שתי הודעות ‏אמיתיות נבלעות | 🔴 1 ‏של אביגיל | ‏הפרדיקט ‏רק ב-`insertMessage`; ‏טסט 7; DoD #8 |
| 7 | ‏הפרדיקט "‏דולף"‏ ל-`insertMessages` ‏בעתיד | ‏אותו קובץ, ‏שתי מתודות | ‏הערת-קוד מפורשת בשתיהן + DoD #8‏א (grep) |
| 8 | ‏קריאה שנייה ל-`formData()` ‏אחרי צריכת הגוף | ‏הרפקטור ב-C2 | DoD #12 (`grep -c 'request.clone()'` = 0) |
| 9 | ‏שער ‏"‏ירוק"‏ ‏ממצב מקומי ולא מהתיקון | ‏מאומת (‏עובדה 1 ‏מול §8ב) | ‏הכנה + ‏ספירה ‏לפי טקסט + **4** ‏מוטציות ב-DoD (2‏א-2‏ד) |
| 10 | ‏שרת שלא עלה נקרא כ"‏באג מוצר"‏ | ‏ממצא 5 | `000` ‏או קוד לא-תקני ⇒ `GATE: ERROR`, exit 2 |
| 11 | ‏הפרדיקט וה-MockDB ‏מתפצלים בשקט | ‏ממצא 🔴 3 | `DEDUP_COLUMNS` ‏מקור יחיד + ‏מוטציות 2‏ב/2‏ג |
| 12 | ‏דליפת אישורים לדוח/‏קוד | `.env` ‏אמיתי בעץ | DoD #11. ‏שמות-שדות בלוגים, ‏לא ערכים |
| 13 | **‏שורות-שער תלויות זו בזו** ⇒ ‏מוטציה מפילה שורות ‏שלא קשורות | r2 ‏ממצא 🔴 1 | ‏טקסט-probe ‏נפרד לכל שורת-מטריצה; ‏המספרים ‏נמדדו (‏עובדה 20) |
| 14 | ‏שורת-probe ‏שורדת cleanup ‏ומאדימה ריצה שנייה | r2 ‏ממצא 4 | ‏כל הטקסטים בקידומת `gate probe ` |

---

## §7 — ‏טריגרים לעצירה (‏עצור ושאל את מרדכי)

- ‏התיקון מחייב **‏שינוי סכימה שאינו `IF NOT EXISTS`** — ‏פקודת-המשימה §6.1.
- ‏מתברר שצריך **‏לגעת בייצור** ‏כדי לאמת — §6.2.
- ‏השער עובר **‏בלי** ‏שנגעת בדדופ, ‏או ש‏מוטציה 2‏א/2‏ב/2‏ג/2‏ד ‏אינה מפילה בדיוק את השורות שנאמרו.
  ‏(‏לפני שאתה עוצר: ‏ודא שהשער סופר **‏לפי טקסט-probe** ‏ולא ‏מצטבר. ‏זה היה הבאג של r2.)
- ‏אתה מוצא את עצמך רוצה להוסיף את הפרדיקט ‏גם ל-`insertMessages`. **‏לא. ‏זה ‏ממצא 🔴 1.**
- ‏שינוי חוזה `WebhookProvider` ‏מתגלגל מעבר ל-3 ‏הקבצים ‏שב-Commit 2.
- ‏3+ ‏גישות לאותה בעיה, ‏אף אחת לא עבדה.
- ‏אתה רוצה לוותר על טסטי `MockDB` (‏הכיסוי היחיד שלו).
- ‏אתה שוקל `wrangler --remote`. **‏לא. ‏עצור.**

---

## §8 — Complexity

| ‏פרמטר | ‏ניקוד |
|---|---|
| ‏שינוי חוזה `WebhookProvider` | +2 |
| Refactor ‏של קוד קיים (‏פרסור form, ‏שכבת אחסון) | +1 |
| Test coverage <70% ‏באזור (‏אפס טסטי-יחידה היום) | +1 |
| ‏הסלייס הקודם באזור חזר עם bugs (NEEDS-REWORK, 11 ‏ממצאים) | +2 |
| TDD ‏מלא ב-Commit 3 | -1 |

**Score**: **5 / 10** → **Tier**: `calev` (light) ‏בסוף הסלייס.
**Verifier-phase**: ‏אופציונלי אחרי Commit 1 (‏שהאדום מדויק). ‏חובה: ‏אימות מלא אחרי Commit 4.

---

## §9 — ‏שאלות פתוחות

| # | ‏שאלה | ‏ברירת מחדל | ‏חוסם? |
|---|---|---|---|
| 1 | ‏מפתח הדדופ = ‏תוכן, ‏לא `receive_date` | ‏ממשיכים — ‏עמד בהתקפת אביגיל | ❌ |
| 2 | ‏חלון הדדופ = 10 ‏דקות | `DEDUP_WINDOW_MS = 10 * 60 * 1000` | ❌ |
| 3 | `+page.server.ts:29-32` ‏מחזיר `authenticated:false` ‏על כל שגיאת DB | ‏מחוץ ל-scope. ‏אחרי המיגרציה הסימפטום נעלם; ‏השורש נשאר | ❌ |
| 4 | ‏הרצת המיגרציה בייצור | ‏פעולת המשתמשת אחרי merge; ‏מתועד ב-README | ❌ |
| 5 | ‏דדופ-תוכן קיים ‏רק ‏במסלול ה-webhook | ‏אם ‏ספק ‏עתידי ‏יביא ‏מסירות בודדות ‏דרך `insertMessages` — ‏הוא לא יקבל דדופ. `ZadarmaProvider.fetchMessages()` ‏מחזיר `[]` ‏במכוון (`zadarma.ts:82-85`) ⇒ ‏לא רלוונטי היום | ❌ |

### ‏ש"פ 1 — ‏הנימוק המלא (‏הקריאה החשובה ביותר בבריף)

‏פקודת-המשימה §3.3: «`UNIQUE(source, receive_date, provider)` ‏נשאר — ‏התיקון במקור
‏ה-`receive_date`». ‏הערת-ההרצה §5: ‏אם אין שדה תאריך, «‏הדדופ חייב להיבנות ממה שכן יציב
(‏למשל טקסט+מקור+יעד) — ‏וההחלטה הזו חייבת להיות מתועדת בבריף עם הראיה».

**‏הראיה נבדקה** (‏לא מהזיכרון): ‏ה-payload ‏האמיתי היחיד בריפו הוא הקבוע ב-`dev/verify-signature.ts`
(‏**‏שורה 10**; grep anchor: `caller_did`) — `{"caller_did":…,"caller_id":…,"text":…}`.
‏שלושה שדות, ‏אין תאריך. ‏שני דפי התיעוד של זדרמה שנבדקו אינם חושפים מפרט webhook ‏ל-SMS.
‏אביגיל הוסיפה: ‏החתימה היא HMAC-SHA1 ‏על `result` ⇒ ‏מסירה חוזרת ‏זהה ‏בית-בית ‏כולל החתימה,
‏ולכן **‏המזהה היציב היחיד שזדרמה מציעה הוא נגזר-תוכן**.

**‏למה אי-אפשר ‏"‏לתקן את מקור ה-`receive_date`"**: ‏כדי ש-`UNIQUE(source, receive_date, provider)`
‏יתפוס מסירה חוזרת, `receive_date` ‏חייב לצאת **‏זהה** ‏בשתי המסירות. ‏בלי תאריך מהספק, ‏הדרך
‏היחידה היא לגזור אותו מהתוכן — ‏ואז הוא מפסיק להיות תאריך. **‏חמישה** ‏צרכנים נשברים:
- `Message.svelte:32` — `new Date(receive_date).toLocaleString()` ⇒ `Invalid Date` ‏על המסך
- `MessageList.svelte:110` — `{#each messages as message (message.receive_date + message.source)}` ⇒ ‏מפתח keyed ‏שבור
- `d1.ts:9` — `ORDER BY receive_date DESC` ⇒ ‏סדר ההודעות מתפרק
- `mock.ts:14-16` — `localeCompare` ‏על אותו שדה
- `idx_messages_receive_date` — ‏אינדקס על זבל

**‏מה שנבחר**: `receive_date` ‏נשאר זמן-קליטה אמיתי (ISO), ‏והדדופ נעשה ב-`insertMessage`
‏על `DEDUP_COLUMNS` ‏בתוך חלון-זמן. ‏זה **‏מקיים** ‏את §3.3 ‏בעיקרו החשוב — ‏הסכימה לא נגעה,
`UNIQUE` ‏נשאר פעיל ‏ומגן על מסלול ימות — ‏ו**‏אינו מפעיל** ‏את טריגר-העצירה של §6.1.

**‏גישות שנשקלו ונדחו**:
| ‏גישה | ‏למה נדחתה |
|---|---|
| `receive_date` = hash ‏של התוכן | ‏שובר 5 ‏צרכנים (‏למעלה) |
| ‏עיגול `receive_date` ‏לדקה/‏שעה | ‏מסירה חוזרת שחוצה גבול-דקה לא תיתפס; ‏ושתי הודעות שונות באותה דקה ‏**‏כן** ‏תדודפנה שגויות ⇒ ‏אובדן מידע |
| ‏עמודת `dedup_key` + `UNIQUE INDEX` ‏חדש | ‏שינוי סכימה — §2 ‏אומר ‏"‏אם אפשר בלעדיו"‏, ‏ואפשר |
| ‏דדופ בלי חלון-זמן | ‏«‏כן» ‏שנשלח שוב בשבוע הבא ייבלע לנצח ⇒ ‏אובדן מידע |
| ‏דדופ ב-route ‏במקום בשכבת האחסון | ‏משאיר את `MockDB` ‏פרוץ |
| ‏דדופ-תוכן ‏גם ב-`insertMessages` | **‏בולע הודעות ימות אמיתיות** — ‏ממצא 🔴 1 |

‏אביגיל r1 ‏על הסעיף הזה: «I could not break it… **‏Do not re-open it.**»

---

## ‏סטיות מהתכנון (‏מתעדכן ע"י אליעזר)

‏אין סטיות מהותיות. ‏כל 5 ה-commits בוצעו בדיוק לפי הסדר, הקבצים והקוד שפורטו ב-§4, וכל 12
‏שורות ה-DoD (‏כולל 4 ‏המוטציות) עברו עם התוצאות המדויקות שהובטחו.

‏שתי הערות תפעוליות קטנות, ‏שאינן סטייה מתוכן הבריף:

1. **`npm run lint`**: ‏הבריף לא כלל את `npm run lint` ‏באף שלב Verification (‏רק `check`,
   `test:unit`, `build`, ‏והשער). ‏נמצא ‏שהפרויקט כולו נושא דריפט קדום מ-prettier (37 ‏קבצים
   ‏שאינם עומדים ב-`useTabs: true`, ‏כולל `d1.ts`, `mock.ts`, `types.ts`, `zadarma.ts`,
   `+server.ts`, `package.json` — ‏אומת: ‏הם לא-תואמים-prettier **‏גם ב-base**, ‏לפני שנגעתי בהם).
   ‏לא הרצתי `prettier --write` על קבצים אלה — ‏זה היה יוצר diff עצום שלא קשור לסלייס, ‏באותו
   ‏אופן שסחיפת ה-`package-lock.json` תועדה מראש כלא-לגעת-בה. ‏שני הקבצים החדשים לגמרי
   (`dedup.ts`, `mock.test.ts`) ‏כן פורמטו עם prettier ‏כי אין להם baseline קודם לשמר.
2. **DoD #9**: ‏בוצע עם webhook ‏אמיתי (חתימת HMAC-SHA1 מחושבת מ-`.env` ‏האמיתי) ‏+ Playwright
   (login ‏אמיתי מול `CLIENT_USERNAME`/`CLIENT_PASSWORD` ‏מקומיים) — ‏לא רק תיאור ידני. ‏צילום
   ‏ב-`/tmp/d1-migration-dedup/phase-dod9.png`.

‏Verifier-phase אחרי Commit 1 (‏אופציונלי לפי §8 בבריף) ‏לא הופעל — ‏האדום היה מדויק ‏ותואם
‏את הצפי שבבריף בדיוק, ‏כך שהאימות המלא (calev, ‏בסוף הסלייס) הוא הבדיקה הקובעת.
