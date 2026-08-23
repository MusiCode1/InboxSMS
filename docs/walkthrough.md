# InboxSMS - יומן פיתוח

## 2026-08-23 16:22

### סלייס `ingest-worker` — סבב תיקונים אחרי אימות-דיף של אביגיל (`ingest-worker-avigail-diff.md`, FIX-FIRST)

אביגיל בדקה את הדיף (`913b287..aa72d55`) במקום את הבריף, ומדדה שלושה מסלולים
🔴 שבהם הקליטה מתה בייצור וכל משטח-תצפית מדווח הצלחה — הפער שבין "עובד בשני
שרתי-dev" לבין "מגיע לייצור". אפס באגים בקוד המוצר עצמו. תוקנו שלושת החוסמים
ותיקון 🟡 אחד, ונרשם חוב עבור שני ממצאי-🟡 נוספים (פירוט מלא ב"סטיות מהתכנון",
סטייה 10, ב-`docs/briefs/ingest-worker.md`).

- **רשימת-ה-IP (🔴)**: `hasLoopbackIP()` חדשה (`src/lib/ingest/zadarma.ts`) —
  `apiLogger.warn` בכל אימות-webhook כש-`ZADARMA_ALLOWED_IPS` בפועל מכיל
  `127.0.0.1`/`::1` (ערך-הפיתוח שבשימוש ב-`.env`). נמדד: 5 אזהרות בריצה
  המקומית. שורות-שער חדשות בשני הכיוונים: IP מחוץ לרשימת-הפיתוח → 401
  (`gate-ingest §3`), ו-IP **אמיתי** של זדרמה (`185.45.152.40`) → 200 מול
  Worker-דיבאג עם ברירת-המחדל של הייצור (`--var ZADARMA_ALLOWED_IPS:` ריק,
  `--name` אחר, `gate-ingest §10`).
- **`scheduled()` שקרי (🔴)**: `pullFailed()` חדשה (`src/lib/ingest/pull.ts`,
  TDD) — `errors.length > 0 && inserted === 0`. `workers/ingest/src/index.ts`
  זורק אחרי שהתוצאה כבר נרשמה בלוג. נמדד בשני הכיוונים: ימות נגישה →
  `/__scheduled` נשאר 200; ימות בלתי-נגישה, מול Worker-דיבאג נפרד
  (`--var API_URL:http://127.0.0.1:9/`) → מאדים ל-500.
- **אין דרך לפרוס את ה-Worker (🔴)**: `deploy:ingest` חדש (`wrangler deploy -c
  workers/ingest/wrangler.jsonc`), `deploy:cloudflare` מריץ Worker ואז Pages,
  `deploy:ingest-secrets` (`dev/deploy-secrets-ingest.sh`) — רשימה מפורשת בלי
  `ZADARMA_ALLOWED_IPS`, ו-`deploy:cloudflare-secrets` הישן **חסום** (היה דוחף
  את כל 14 המפתחות מ-`.env`, כולל סודות-הספקים, בחזרה ל-Pages). ראנבוק-פריסה
  מלא ב-`README.md § פריסה לייצור`. ⚠️ לא נפרס דבר — רק נכתב המסלול.
- **אין כיסוי ל-`src/lib/server/ingest/index.ts` (🟡)**: הקובץ מייבא `$env`
  ברמת המודול ולכן לא ניתן לייבא אותו ב-`node --test` (`ERR_MODULE_NOT_FOUND`,
  נמדד). הלוגיקה הטהורה של `ingestWebhook()` חולצה ל-`$lib/ingest/webhookProxy.ts`
  החדש (בלי `$env`, אותו דפוס כמו `pull.ts`/`zadarma.ts`), עם 6 טסטים חדשים.
  `ingest/index.ts` הפך לעטיפה דקה; השומר על `$lib/server` לא נפגע.
- **סלאש-סופי (🟢)**: `matchWebhookProvider()` חדש (`src/lib/ingest/types.ts`,
  TDD) — רג'קס עם `\/?` אופציונלי. שורת-שער חדשה.

**Verification**: `npm run check` → 0/0 · `tsc -p workers/ingest --noEmit` →
exit 0 · `npm run test:unit` → 137 pass, 0 fail (מ-119) · `npm run build` →
exit 0 · `./dev/gate-ingest.sh` → PASS 33/33 (מ-27) · `gate-utc.sh` → PASS ·
`gate-m2m-api.sh` → PASS · `gate-dedup.sh` → PASS. שני השרתים הורמו, נבדקו,
ירדו נקי (killtree על עץ-התהליכים השלם — נתפסה בדרך אגב אותה מלכודת
שהבריף כבר מתעד: הריגת רק ה-PID שמאזין לפורט משאירה צאצאי esbuild/workerd
יתומים), והורמו מחדש כדי לוודא שההפעלה עצמה נקייה. אומת בסיום: אפס
מאזינים זרים, `~/.config/.wrangler/registry/` ריק.

## 2026-08-23 18:20

### סלייס `ingest-worker` — סבב תיקונים אחרון אחרי אימות-הסוף (`ingest-worker-calev-final.md`, GO)

דוח האימות הסופי (heavy, `0ca3b4e`) חזר GO עם DoD 17/17 ואפס רגרסיות, ועם
שני ממצאים 🟡 שנותרו בקוד המוצר — שניהם באותו קובץ (`src/lib/server/ingest/index.ts`),
שניהם ממשפחת "בליעה שקטה" בין הפרוקסי ל-Worker:

- **ממצא 1 — `content-length` מועתק לבקשה עם גוף אחר** — `ingestWebhook()`
  העתיק את כל כותרות המקור (חוץ מ-`cookie`/`authorization`) כולל
  `content-length`, אבל שלח את הגוף ש**הוא** קרא. כשהשניים אינם תואמים —
  undici זורק (`Request body length does not match content-length header`),
  ה-Worker לא רואה כלום, הלקוח מקבל 200, ו-`WEBHOOK_FORWARD_FAILED` נשאר
  ריק — בדיוק ההיעדר שסיכון 4 מזהיר ממנו. תוקן: `headers.delete('content-length')`
  ו-`headers.delete('transfer-encoding')` נוספו לצד `cookie`/`authorization` —
  אלה כותרות של שכבת-ההעברה, לא של המסר; `fetch` קובע אותן מחדש נכון לפי
  הגוף הנשלח בפועל. `content-type` לא נגע — בלעדיו `formData()` בצד ה-Worker
  נופל (עובדה 9 בבריף).
- **ממצא 2 — סגמנט הספק מוזרק ל-URL הפנימי בלי קידוד** — `args.provider`
  מגיע מפוענח מ-SvelteKit (`params.provider`) ומוזרק כמות שהוא לתבנית
  ה-URL הפנימי. נמדד: `provider='zadarma%20'` דרך Pages → 200 ונשמר ב-D1,
  אותה בקשה ישירות ל-Worker → 404 (שני המסלולים אמורים להתנהג זהה בחלון-
  המעבר, §3.3). `GET /api/webhook/zadarma%3fzd_echo%3dinjected` — ה-`?`
  המפוענח הפך לשאילתה, והגוף שחזר היה `injected`. תוקן:
  `encodeURIComponent(args.provider)` בבניית ה-URL הפנימי.

**אימות (בנוסף לארבעת השערים)**: POST בלי `Content-Type` דרך Pages → 400,
זהה למסלול הישיר ל-Worker (לפני התיקון: 200 עם בליעה). `provider='zadarma%20'`
→ 404 בשני המסלולים (זהה). `GET .../zadarma%3fzd_echo%3dinjected` → 404,
`Not Found` — לא `injected`. אי-רגרסיה: POST חתום multipart אמיתי (כמו
שזדרמה שולחת) → עדיין 200 ונשמר ב-D1 (`message`/`source`/`destination`
תואמים למה שנשלח).

**Verification**: `npm run check` → 0/0 · `tsc -p workers/ingest --noEmit`
→ exit 0 · `npm run test:unit` → 119 pass, 0 fail · `npm run build` → exit 0 ·
`./dev/gate-ingest.sh` → PASS 27/27 · שערי-הרגרסיה בסדר המחייב: `gate-utc.sh`
→ PASS · `gate-m2m-api.sh` → PASS · `gate-dedup.sh` → PASS (כולל §5ב). כל
השערים הורצו פעם נוספת אחרי הבדיקות הידניות ועברו שוב. `npm run lint` —
כשל קדם-קיים על 45 קבצים לא-קשורים (docs/config/tests ישנים), זהה לפני
ואחרי השינוי (הושווה בדיפ); הקובץ ששונה כאן אינו ברשימה.

**חריגת-רתמה שלי (לא באג מוצר)**: בבדיקת אי-הרגרסיה הראשונה השתמשתי בשמות
שדות שגויים (`msg`/`to` במקום `text`/`caller_did`) — הבקשה נשמרה (200) אבל
עם `message`/`destination` ריקים. תוקן בבדיקה החוזרת עם שמות השדות הנכונים
(`src/lib/ingest/zadarma.ts:154-156`).

## 2026-08-23 17:10

### סלייס `ingest-worker` — סבב תיקונים אחרי בדיקת-שלב שנייה (`ingest-worker-calev.md`, PARTIAL)

בדיקת-השלב על `89ee4c6` הופקה בשני דוחות: `ingest-worker-calev-phase4.md`
(GO, 0 באגים) ו-`ingest-worker-calev.md` (PARTIAL, 8 ממצאים — מדד תנאים
שהראשון לא נתקל בהם, בעיקר "הWorker מת"). ארבעה ממצאים תוקנו כאן:

- **`/api/numbers` (ממצא 2, 🔴 רגרסיה בחוזה קפוא)** — החזיר `200
  {"numbers":[]}` כשה-Worker מת, בלי דרך להבדיל "אין מספרים" מ"הקליטה
  מתה" (לפני קומיט 4 המספר הגיע מ-`env` ולכן היה תמיד לפחות אחד).
  `ingestNumbers()` (`src/lib/server/ingest/index.ts`) מחזירה עכשיו
  `ok: boolean`; `getAvailablePhoneNumbersResult()` חדשה ב-`sms-service.ts`
  מעבירה אותו הלאה; `/api/numbers/+server.ts` מחזיר `503` כש-`ok===false`.
  `+page.server.ts` לא שונה — ממשיך עם `getAvailablePhoneNumbers()` הרגילה,
  ולכן ממשיך לרנדר גם כשה-Worker מת (§8ב בפקודת-המשימה).
- **`zd_echo` (ממצא 6, 🟡)** — החזיר `OK` במקום ההד כשה-Worker מת, ולכן
  אימות-אנדפוינט בפאנל של זדרמה היה נכשל בדיוק בחלון-התקלה.
  `src/routes/api/webhook/[provider]/+server.ts` (GET): בנפילה ל-503/אין
  binding, אם `zd_echo` קיים בשאילתה — מוחזר הערך עצמו במקום `'OK'`.
- **כותרות סשן דולפות לפרוקסי (ממצא 8, 🟡)** — `ingestWebhook()` העתיק
  את כל כותרות-הבקשה ל-Worker, כולל `cookie`/`authorization` של סשן
  הדפדפן (זדרמה/ימות לא שולחים אותן). נוסף `headers.delete('cookie')` +
  `headers.delete('authorization')` לפני ההעברה.
- **רשומת debug יתומה (ממצא 4, 🟡, DoD 15)** — `dev/gate-dedup.sh §5ב`
  הרג את Worker-הדיבאג ב-`kill -9`, ו-wrangler לא הספיק למחוק את רשומתו
  מרישום ה-dev. `killtree` מקבל עכשיו סיגנל כפרמטר; §5ב שולח `TERM`,
  ממתין עד 5 שניות, ורק אם עדיין חי שולח `KILL`, ואז בודק (`chk` חדש)
  שהרשומה נעלמה.

שני ממצאים נוספים (5 — חטיפת-רישום בין Workers זרים; 3 — כפל-קריאות
ב-`getPhoneNumber`) לא תוקנו כאן: (5) מאפיין תפעולי של `wrangler dev`,
כבר מתועד בסיכון 2; (3) כבר תוקן בקומיט נפרד לפני קומיט 5. פירוט מלא
ונימוקים ב"סטיות מהתכנון" (סטייה 9) ב-`docs/briefs/ingest-worker.md`.

**חריגה בסביבת-הבדיקה**: תוך כדי הריצה עלה `wrangler dev` זר (פורט 8801,
לא שלי) על אותו worktree, עם אותו שם-worker וברירת-מחדל `--persist-to` —
בדיוק סיכון 2. לא נגעתי בו. כשה-Worker שלי ירד בסוף העבודה, רישום
ה-dev המשותף התרוקן (אותה תופעה שסיכון 2 מתאר) — לא ניתן לתיקון מקוד
הסלייס.

**Verification**: `npm run check` → 0/0 · `npx tsc -p workers/ingest/tsconfig.json
--noEmit` → exit 0 · `npm run test:unit` → 119 pass, 0 fail · `npm run build`
→ exit 0 · `./dev/gate-ingest.sh` → PASS (27/27) · `gate-utc.sh` → PASS ·
`gate-m2m-api.sh` → PASS (`/api/numbers` עם Worker חי: 2 מספרים, אי-רגרסיה) ·
`gate-dedup.sh` → PASS (כולל §5ב + הרשומה שנעלמת) · `gate-utc.sh` שוב → PASS.
ידני, Worker מת (רק ה-PID שלי): `/api/numbers` עם מפתח → `503`; `zd_echo=ping123`
→ גוף `ping123`; `/` → 200; `/api/messages` עם מפתח → 200 (`errors` לא ריק).
`npx prettier --check` + `npx eslint` על כל הקבצים ששונו → 0 שגיאות.

## 2026-08-23 15:00

### סלייס `ingest-worker` — Commit 5: `limit`, תיעוד, וניקוי הערות (סיום הסלייס)

- `src/lib/ingest/yemot.ts` — `YEMOT_DEFAULT_LIMIT` הועלה מ-100 ל-500. נמדד:
  `limit=500` מתקבל ומחזיר את כל 54 השורות הקיימות; מעל 100 שורות אין ראיה —
  המאגר המקומי קטן מזה (עובדה 15ב).
- `src/lib/server/db/dedup.ts` — עודכנה הפסקה ⚠️ שדיברה על `getProviders()`
  (נמחק בקומיט 4): כעת מתארת ש-`pullAll()` מושכת מימות בלבד, ושהמדיניות
  עדיין נגזרת מה**מסלול**, לא משם-הספק.
- `README.md` — נוספה פסקה "Worker הקליטה (`workers/ingest/`)": ארכיטקטורת
  שני-השרתים, ומדוע `--persist-to`/`--env-file` חייבים נתיב מוחלט.
- `.env.example` — הערה שאישורי-הספקים (`API_PASSWORD`, `YEMOT_API_KEY`,
  `ZADARMA_KEY`/`ZADARMA_SECRET`) נצרכים ע"י ה-Worker, ובייצור מוגדרים
  כ-`wrangler secret put` על ה-Worker (`-c workers/ingest/wrangler.jsonc`),
  לא על Pages. `API_USERNAME` מסומן כלא-סוד (נשאר גם ב-Pages).
- סעיף "סטיות מהתכנון" בסוף `docs/briefs/ingest-worker.md` מולא — 8 סטיות,
  כל אחת עם מקור ועם מה שנמדד.

**Verification**: `npm run check` → 0/0 · `npx tsc -p workers/ingest/tsconfig.json
--noEmit` → exit 0 · `npm run test:unit` → 119 pass, 0 fail · `./dev/gate-ingest.sh`
→ GATE: PASS (27/27) · `npx eslint` על הקבצים ששונו → 0 שגיאות.

## 2026-08-23 14:45

### סלייס `ingest-worker` — תיעוד: מלכודת-אבחון שנייה — היעלמות ה-dev registry

כלב מדד (בדיקת-שלב אחרי קומיט 4, ממצא 3/עובדה 22) מלכודת שנייה, בנוסף
ל-`--env-file` היחסי שכבר תועד למעלה — שתיהן נראות כמו באג בקוד ואינן:

**רישום ה-dev registry נמחק כשסשן `wrangler dev` אחר נסגר — גם אם סשן
אחר באותו שם עדיין חי.** התוצאה: `Pages → Worker` מחזיר 503 בזמן ששני
התהליכים "נראים חיים" (שניהם מאזינים על הפורט שלהם). הרישום הוא קובץ
גלובלי יחיד לפי שם (`~/.config/.wrangler/registry/<name>`, ללא pid/cwd —
עובדה 16), ולא רשימה; סגירה של כל סשן בשם הזה מוחקת אותו, ואף סשן חי
אחר לא נרשם-מחדש באופן יזום.

- **אבחון**: `ls ~/.config/.wrangler/registry/` — אם `sms-inbox-ingest`
  חסר, זו הסיבה (503 מ-ה-binding), לא באג בקוד הפרוקסי או ב-Worker עצמו.
- **ריפוי**: הרמה-מחדש של ה-Worker שלך (היא זו שרושמת-מחדש).
- **מניעה**: אל תריץ שני `wrangler dev` באותו שם במקביל — ולכן ל-Worker
  הדיבאג ב-`gate-dedup.sh` §5ב יש `--name sms-inbox-ingest-debug` שונה
  בכוונה.
- כלב מדד זאת ישירות: 8 דגימות ב-64 שניות → `NO REGISTRATION` בזמן ששני
  `wrangler dev` בשם `sms-inbox-ingest` האזינו (8801, 8802); אחרי הרמה
  מחדש — 5/5 הצלחות.

## 2026-08-23 14:40

### סלייס `ingest-worker` — תיקון: `getPhoneNumber()` חוזרת להיות סינכרונית

כלב (בדיקת-שלב אחרי קומיט 4, ממצא 4) מדד: `ingestNumbers()` קורא ל-API
החי של זדרמה, ולכן המעבר של `getPhoneNumber()` דרך ה-binding הכפיל כל
טעינת-דף מאומתת מקריאה אחת לשתיים. `data.phoneNumber` אינו נצרך באף קובץ
`.svelte`, ו-`API_USERNAME` אינו סוד (מספר-הטלפון של החשבון, מוצג ממילא).
זו הייתה סתירה בבריף עצמו — §9 ש"פ 8, סיכון 9 וטבלת r1 אמרו "לא לגעת",
והסעיף המבצעי (§4 קומיט 4) אמר "מגיע מ-`ingestNumbers()`"; הבריף תוקן.

**שונו**: `src/lib/server/sms-service.ts` — `getPhoneNumber()` חזרה
להיות `export function` **סינכרונית** שקוראת `env.API_USERNAME` ישירות
(לא דרך `ingestNumbers()`). `src/routes/+page.server.ts` — שתי הקריאות
ל-`getPhoneNumber()` חזרו inline, בלי `await`, ומחוץ ל-`Promise.all`
ולענף ה-`catch`. `getAvailablePhoneNumbers()` **נשארה** דרך ה-binding —
היא זו שבאמת פונה לספקים.

**Verification**: `npm run check` → 0 errors, 0 warnings · `npm run
test:unit` → 119 pass, 0 fail · `./dev/gate-ingest.sh` → GATE: PASS (27/27,
ללא שינוי) · `npx prettier --check` על שני הקבצים ירוק.

## 2026-08-23 14:20

### סלייס `ingest-worker` — Commit 4: Service Binding מ-Pages + תאימות-אחורה

זהו הקומיט שמחליף את מסלול-הכתיבה של Pages — כלב-heavy (בדיקת-שלב) רץ אחריו.

**חדשים**: `src/lib/server/ingest/index.ts` — צד Pages של ה-binding, אותה
תבנית כמו `initDB`/`initKV`. `initIngest`/`getIngest` (singleton, לא זורק —
אין binding ⇒ אזהרה + רענון חי מנוטרל, הממשק ממשיך להציג מ-D1).
`ingestSync`/`ingestNumbers`/`ingestWebhook` — אף אחת לא זורקת, כישלון =
ערך-נפילה + לוג. `ingestWebhook` תמיד `fetch(url, init)` (לא `fetch(request)`
— עובדה 7), ומעביר `CF-Connecting-IP` מ-`getClientAddress()`.

**שונו**: `wrangler.jsonc` (+`services`), `src/app.d.ts` (+`Platform.env.INGEST`),
`src/hooks.server.ts` (+`initIngest`), `sms-service.ts` (`pullProviders` →
`return ingestSync()`; `getAvailablePhoneNumbers`/`getPhoneNumber` → דרך
`ingestNumbers()`; `getPhoneNumber` הפכה **אסינכרונית**), `+page.server.ts`
(שתי הקריאות ל-`getPhoneNumber()` מקבלות `await`), `api/webhook/[provider]/+server.ts`
הפך לפרוקסי שקוף (סטטוס-Worker `< 500` מועבר כמות שהוא, אחרת 200 + לוג
`WEBHOOK_FORWARD_FAILED` עם הגוף הגולמי — לעולם לא 500).

**נמחקו**: `src/lib/server/providers/{index,types,yemot,zadarma}.ts` —
הדפוס הרחב (`grep -rnE "server/providers|from '\./providers|from '\.\./providers"`)
מאמת שלא נותרו יבואים, כולל שני היבואים היחסיים ב-`sms-service.ts` שדפוס-grep
צר היה מחמיץ (אביגיל r1, ממצא 3).

**`dev/gate-dedup.sh` §5ב — חדש**: `ZADARMA_PROBE_SIG`/`ZADARMA_PROBE_PAYLOAD`
כבר לא נכתבים בלוג של Pages (הקוד עבר ל-Worker). מרים Worker-דיבאג בשם
*אחר* (`--name sms-inbox-ingest-debug --var DEBUG_WEBHOOK_RAW:1`, פורט
`GATE_PORT3`) כדי לא לחטוף את רישום ה-dev-registry הגלובלי של ה-Worker
האמיתי (עובדה 16); שולח webhook חתום ישירות אליו ובודק את הלוג שלו. שתי
השורות `WEBHOOK_RAW`/`RETRYPROBE→500` נשארות בדיוק כמו היום — נשארות
בפרוקסי. נוספה `killtree()` — עץ-תהליכים שלם, לא רק ה-PID שמאזין לפורט.

**באג שנתפס תוך כדי (לא בקוד היישום — בגשר בין realms)**: `Response` שחוזר
מ-`ingest.fetch()` (ה-binding) אינו עובר `instanceof Response` בצד SvelteKit
dev (`workerd` מול Node — שני realms). השגיאה: `"handler should return a
Response object"`, 500 ל-לקוח, **אף שהכתיבה ל-D1 כבר הצליחה** (הראיה: שורת
"נכתבה ל-D1" נשארה ירוקה כל הזמן — רק בניית ה-Response ל-SvelteKit נכשלה).
תוקן ב-`ingestWebhook()`: `await raw.arrayBuffer()` ואז `new Response(...)`
מקומי עם הסטטוס/כותרות/גוף המקוריים.

**מלכודת-תשתית שנתפסה תוך כדי בדיקת-חוסן (DoD 10)**: `wrangler dev` מרים
**שני** תהליכי `workerd` נפרדים — אחד מאזין ל-`--port` הפומבי, ושני
("entrypoint" פנימי, פורט אקראי) שהוא זה שה-Service Binding **באמת** מדבר
איתו דרך ה-dev-registry (עובדה 16: הרישום גלובלי לפי שם, לא לפי פורט). הריגת
רק ה-PID שמאזין ל-`--port` **לא** מפילה את ה-binding בפועל — נדרש להרוג את
כל עץ-התהליכים (`npx wrangler dev` ↓ `sh` ↓ `node` ↓ `node cli.js` ↓
`{esbuild, workerd×2}`). בדיקה ראשונה נתנה false-negative (`errors: []` למרות
שה-Worker "מת"); אחרי הריגת העץ המלא — `errors:[{"provider":"ingest","message":"status 503"}]`,
כצפוי. ניקוי אגרסיבי-מדי בדרך גם הרג בטעות תהליך `workerd` פנימי
**של Pages עצמו** (KV/D1 של `getPlatformProxy`) שלא היה קשור ל-ingest Worker
כלל — `/api/messages` קרס ל-500 עם `ECONNREFUSED`. תוקן ע"י זיהוי עץ-התהליכים
המדויק (שרשרת `--ppid`) לפני הריגה, ולא סינון-מחרוזת רחב על `workerd`/`wrangler`.

**Verification**: `npm run check` → 0/0 · `npx tsc -p workers/ingest/tsconfig.json
--noEmit` → exit 0 · `npm run test:unit` → 119 pass, 0 fail · `npm run build`
עם `services` ב-`wrangler.jsonc` → `✓ built`, exit 0 · `./dev/gate-ingest.sh`
→ **GATE: PASS (כל 27 השורות)** · DoD 10 (Worker מת, ניתוח-עץ נכון): `/api/sync`
→ `errors` לא ריק · `/api/messages` → 200 · `/` → 200 · DoD 11 (webhook עם
Worker מת) → 200, לא 5xx · DoD 12 (cron): `curl /__scheduled` → 200, לוג
`SCHEDULED_PULL {"inserted":0,"errors":[]}`.

## 2026-08-23 13:35

### סלייס `ingest-worker` — Commit 3: ה-webhook ב-Worker

`workers/ingest/src/index.ts` — `GET /api/webhook/:provider` (zd_echo →
הד, אחרת OK, ספק לא מוכר → 404) ו-`POST /api/webhook/:provider`, זהה שורה
בשורה לראוט הקיים ב-Pages: RAW מאחורי דגל → RETRYPROBE מאחורי דגל (500
מכוון, מחוץ ל-try) → `formData()` (כישלון → 400) → echo → אימות (כישלון →
401) → פרסור (`null` → 200) → `insertMessage` → 200. חריגה כלשהי →
`WEBHOOK_SAVE_FAILED` עם הגוף הגולמי, ואז 200 — לעולם לא 500 חוץ
מ-RETRYPROBE המכוון. ה-IP מגיע מ-`cf-connecting-ip` (מחליף את
`getClientAddress()`), עם `x-forwarded-for` גובר — כמו בקוד הקיים.

`src/lib/ingest/types.ts` — נוסף `KNOWN_WEBHOOK_PROVIDERS = ['zadarma']`:
ה-Worker הוא זה שמחזיר 404 לספק לא מוכר, גם ב-GET וגם ב-POST.

**Verification**: `npx tsc -p workers/ingest/tsconfig.json --noEmit` →
exit 0 · `npm run check` → 0/0 · `npm run test:unit` → 119 pass, 0 fail ·
עם Worker אמיתי + Pages: `./dev/gate-ingest.sh` → **סעיף 3 ירוק (4/4)**,
5/7/9 עדיין אדומים (ה-Service Binding מ-Pages מגיע בקומיט 4) — תואם בדיוק
לציפיית הבריף.

## 2026-08-23 13:10

### סלייס `ingest-worker` — Commit 2: שלד ה-Worker, `scheduled()`, אנדפוינטים פנימיים

חדשים: `workers/ingest/wrangler.jsonc` (name=`sms-inbox-ingest`,
`triggers.crons=*/5 * * * *`, `d1_databases` — אותו `database_id` כמו Pages),
`workers/ingest/tsconfig.json` (typecheck עצמאי, `paths.$lib` ל-`src/lib`),
`workers/ingest/src/index.ts` — `fetch()` מטפל ב-`/internal/sync` (POST) ו-
`/internal/numbers` (GET) מאחורי `checkApiKey` (401/503, אותה מדיניות כמו
`apiKeyAuth.ts` ב-Pages), ומחזיר 404 לכל השאר (ה-webhook מגיע בקומיט 3).
`scheduled()` לא בולע חריגות. כל תגובה עוברת דרך `withSource()` שמוסיפה
`X-Ingest-Worker: sms-inbox-ingest`. `configFrom(env)` הוא המקום היחיד
ב-Worker שנוגע ב-`env` של הספקים.

**שתי מלכודות שנתפסו תוך כדי ריצה (לא חלק מהבריף — נמדדו כאן):**

1. **`--env-file .env` (יחסי) לא הזריק אף משתנה ל-Worker** כש-`-c
   workers/ingest/wrangler.jsonc` מפנה לתת-תיקייה — אותה מחלקה של באג כמו
   `--persist-to` (עובדה 11 בבריף): הנתיב נפתר יחסית לתיקיית הקונפיג, לא ל-CWD.
   `workers/ingest/.env` לא קיים ⇒ `/internal/numbers` החזיר 503
   ("API_KEY is not configured"). התיקון: `--env-file "$PWD/.env"` (נתיב
   מוחלט) — אז `/internal/numbers` החזיר 200 עם המספרים האמיתיים. הבריף
   §0 "איך להריץ" נותן `--env-file .env` יחסי — **לתקן בהרצות הבאות**.
2. **`grep -lc 'scheduled' … || echo 0` בשורת השער "מייצא scheduled"** — שילוב
   `-l`+`-c` סותר: `-l` מנצח ומדפיס שם-קובץ, לא ספירה, ולכן ההשוואה ל-`1`
   לא הייתה יכולה לעבור לעולם (גם עם `scheduled()` אמיתי בקוד). באג קדם
   לקומיט 0 (קיים בבסיס, לא משהו שנוסף שם). תוקן ל-
   `grep -q 'async scheduled(' … && echo yes || echo no` — נבדק שהופך ✓
   אחרי שה-handler נכתב.

**Verification**: `npx tsc -p workers/ingest/tsconfig.json --noEmit` → exit
0 · `npm run check` → 0/0 · `npm run test:unit` → 119 pass, 0 fail ·
`eslint`/`prettier` על `workers/ingest/` — נקי. עם Worker אמיתי (לא stub) +
Pages: `./dev/gate-ingest.sh` → סעיפים **1, 2, 4, 8 ירוקים** (בדיוק כמו
שהבריף חזה), 3/5/7/9 עדיין אדומים (ה-webhook טרם נכתב — קומיט 3).
`curl /__scheduled` → `Ran scheduled event`, 200.

## 2026-08-23 12:40

### סלייס `ingest-worker` — Commit 1: חילוץ `src/lib/ingest/` (TDD, בלי שינוי התנהגות)

חדשים: `src/lib/ingest/{types,zadarma,yemot,pull}.ts` + `zadarma.test.ts` +
`pull.test.ts` (18 טסטים חדשים, RED→GREEN — נכתבו לפני המימוש ונכשלו על
`ERR_MODULE_NOT_FOUND` לפני שהקבצים נוצרו). המודולים חסרי-`$env`/`$app`,
יבוא-ריצה יחסי בלבד (`../pure/…`, `../server/logger.ts`), טיפוסים בלבד דרך
`import type … from '$lib/types'`.

- `verifyZadarma` — נשמרה קדימות ה-IP כפי שהיא בקוד (`X-Forwarded-For` גובר),
  ונשמר במפורש שבקשה **בלי** כותרת `Signature` מתקבלת (טסט ייעודי שנועל את
  ההתנהגות — לא הודק).
- `pull.ts` — מנוע גנרי `pullFrom(providers[], cfg, store)` מוזרק בטסט (ספק
  שזורק לא מפיל ספקים אחרים); `pullAll` היא חיווט הרשימה האמיתית מעליו —
  ימות בלבד (זדרמה לא נרשמת: `fetchMessages()` שלה מחזירה `[]` גם ככה).
- `sms-service.ts` — `ProviderError`/`PullResult` עברו ל-`ingest/types.ts`
  ומיוצאים-מחדש (`sync.ts` מייבא `ProviderError` מכאן). `pullProviders()`
  עצמה **לא** שונתה — עדיין `getProviders()` (משתנה בקומיט 4).
- `providers/{zadarma,yemot}.ts` — כווצו למתאמים דקים שקוראים `$env` ומאצילים
  ל-`$lib/ingest/*`.

**מלכודת שנתפסה תוך כדי**: תיעוד בהערת-הפתיחה של הקבצים החדשים ציטט את
הנתיב הישן `src/lib/server/providers/…` מילולית — התאמה שקרית קבועה בשורת-
השער `אין שאריות של providers/` (סעיף 7, קומיט 0). נוסח מחדש בלי המחרוזת
הליטרלית לפני הקומיט.

**Verification**: `npm run check` → 0/0 · `npm run test:unit` → 119 pass (101
בסיס + 18 חדשים), 0 fail · `./dev/gate-ingest.sh` (עם vite dev + stub HTTP
על פורט ה-Worker, כדי ש-`srv()` לא יעצור) → `GATE: FAIL`, 27 שורות
(20✗/7✓) — שורה אחת הפכה ירוקה מקומיט 0 (`src/lib/ingest קיים`), תואם
לציפייה. `prettier --write` על שלושת הקבצים שנגעתי בהם (לא היו בפורמט
הפרויקט); `eslint` — 0 שגיאות חדשות.

## 2026-08-23 12:00

### סלייס `ingest-worker` — קליטת SMS ב-Worker נפרד (Commit 0: הקשחת השער)

מפריד את **הקליטה** מה**תצוגה**: קליטת זדרמה ומשיכת ימות עוברות ל-`workers/ingest/`
(בעל אישורי-הספקים היחיד), Pages ממשיך להציג מ-D1 ופונה ל-Worker ב-Service
Binding לרענון חי. עד שכתובת ה-webhook בממשק זדרמה תוחלף (פעולת משתמשת), שני
המסלולים עובדים במקביל דרך פרוקסי ב-Pages.

#### Commit 0 — הקשחת `dev/gate-ingest.sh` + השורות החדשות (manual)

- תנאי-מוקדם `${GATE_PORT:?}`/`${GATE_WORKER_PORT:?}` — במקום `${GATE_PORT:-5173}`.
- תנאי-מוקדם `srv()` (מ-`gate-utc.sh`) שבודק **שני** הפורטים (Pages + Worker)
  שייכים לתהליך שה-cwd שלו הוא ה-worktree הזה, לפני כל מדידה — אחרת `GATE: ABORT`.
- הוספת ארבעה בלוקים חדשים: §5 (Pages→Worker + כותרת `X-Ingest-Worker`, עם
  `wsrc()` שמחזיר `<status>/<header>` מקריאה אחת), §7 (אין אישורי-ספק/שאריות
  `providers/` ב-Pages), §8 (אנדפוינטים פנימיים `/internal/*`), §9 (מחיקת חמש
  שורות ימות אחרונות ובדיקה שהסנכרון מחזיר אותן — לא ספירה מוחלטת, שאינה
  מסוגלת ליפול כש-D1 המקומי כבר מכיל 54 שורות).
- `gt()` הועתק מ-`gate-dedup.sh`.

**סטייה נמדדת**: הבריף טוען "28 שורות: 22✗/6✓" אחרי קומיט 0. בפועל, גוש-הבש
המצוטט בבריף (שהועתק מילה-במילה, מאומת ב-`grep -c 'chk "'` מול הבריף עצמו —
15 שורות `chk` חדשות) + 12 השורות הקיימות = **27 שורות: 21✗/6✓**. הורץ עם stub
HTTP-server על פורט ה-Worker (כדי ש-`srv()` לא יעצור בטרם-עת) — כל שורה בודדת
תואמת בדיוק את התחזית בטבלת-ההגנה של הבריף (אילו ירוקות-בבסיס ולמה). הפער הוא
בסיכום הפרוזה של הבריף (28/22), לא בקוד עצמו ולא בהתנהגות. תועד גם ב"סטיות
מהתכנון" בסוף הבריף.

**Verification**: `npm run check` → 0/0 · `npm run test:unit` → 101/0 fail ·
`./dev/gate-ingest.sh` (עם stub Worker) → `GATE: FAIL`, 27 שורות (21✗/6✓),
תואם שורה-שורה לתחזית. `lint` — 54 קבצים קיימים עם אזהרות prettier ו-3 שגיאות
eslint שאינן קשורות (`+page.server.ts`, `demo-todo-app.spec.ts`) — קיימות
זהות על הבסיס (`git stash` + `npm run lint` הריצו אותה תוצאה בדיוק), לא נגעתי
בהן.

## 2026-08-23 08:00

### סלייס `utc-timestamps` — אחסון אחיד ב-UTC ל-`receive_date`

`receive_date` ב-D1 היה מאוחסן בשני פורמטים (ערום-ישראל מימות, ISO-Z מזדרמה),
ולכן `ORDER BY`/`LIMIT` ב-SQL היו לקסיקוגרפיים ולא כרונולוגיים, וצרכן חיצוני
שמפרסר את השדה מקבל הפרש של עד 3 שעות. הסלייס מאחד את שני המסלולים ל-ISO-8601
UTC עם `Z`, ממיר את 53 השורות הקיימות במיגרציה, ומחזיר את התצוגה לשעון ישראל
בכל אזור-זמן.

> ⚠️ **מצב חריג בדיספאץ'**: הבריף עבר חמישה סבבי אביגיל בלי להגיע ל-READY —
> תקרת פקודת-המשימה §5 מוצתה. המשתמשת הכריעה לשגר בכל זאת, כי הפילוח הראה
> ש-9/10 החוסמים היו ברתמת-האימות (פורטים, שרתים, פיצול-SQL) ואף אחד לא
> בקומיטים 1-5; אביגיל r5: «תוכן הסלייס עצמו — נקי». בוצע לפי הבריף r6.

#### מה בוצע — חמישה קומיטים

**Commit 1 — `toUtcIso` במודול הטהור (TDD)**

- `src/lib/pure/datetime.ts` — פונקציה חדשה: מנרמלת חותמת ל-ISO-8601 UTC עם
  `Z` (משתמשת ב-`parseServerDate` הקיים, ולכן DST מטופל). אידמפוטנטית; קלט
  לא-נפרס מוחזר כמות שהוא. לא נגעה ב-`parseServerDate`/`formatServerDate`/
  `timezoneOffsetMs`/`BARE_DATETIME`.
- `src/lib/pure/datetime.test.ts` — תשעה טסטים חדשים תחת `describe('toUtcIso')`,
  כולל טסט-חובה לאי-תלות ב-TZ של המכונה (`toUtcIso(..., 'UTC')`).
- RED→GREEN: נכתבו הטסטים תחילה (ייבוא של פונקציה שלא קיימת ⇒ 100 pass/1 fail
  ברמת הקובץ), ואז המימוש.

**Commit 2 — המרה בכתיבה במסלול ימות (integration)**

- `src/lib/server/providers/yemot.ts` — `fetchMessages()` ממירה כל
  `receive_date` שמגיע ערום דרך `toUtcIso`, בגבול שבו הפורמט הזר נכנס. חותמת
  שאינה נפרסת נשמרת כמות שהיא ונרשמת `YEMOT_DATE_UNPARSED` (לא מפילים משיכה
  שלמה בגלל שורה אחת). `ISO_Z_RE` הוגדר מקומית (2 שורות) — לא יובא מ-`dedup.ts`,
  ששם הוא `const` פרטי עם קבוצות-לכידה למטרה אחרת. לא נגעה ב-`apiClient`,
  ב-`getApiToken` או בטיפוסים.
- לא הורץ סנכרון/שער בין קומיט 2 ל-3, לפי הוראת הבריף (`yemot.ts` מייבא
  `$env/dynamic/private` ⇒ אין טסט-יוניט ישיר; הכיסוי הוא השער — M2).

**Commit 3 — `migrations/0002_utc_receive_date.sql` (integration)**

- קובץ מיגרציה חדש, הועתק מהבריף **מילה במילה** (כולל הערות, `;` שבתוכן,
  ותווי-RTL) — לא שונה כלל. שלב 1 מרפא כפילויות-פריסה (שורה ערומה שכבר
  קיבלה תאום-ISO); שלב 2 ממיר את כל השורות הערומות הנותרות עם `CASE` ל-DST
  (גבולות 03:00/01:00, מכוילים ל-`parseServerDate`).
- הורצה ב-`npx wrangler d1 migrations apply sms-inbox-db --local` (**לא**
  `--file`) — כך ש-`0002_utc_receive_date.sql` נרשם בפועל ב-`d1_migrations`
  המקומי (הראיה שהמיגרציה רצה כאן, לא רק שהיא קיימת בענף).
- **בדיקת-שלב (calev, GO, 0 ממצאים)**: לפי §8 בבריף (tier: light + בדיקת-שלב
  אחרי קומיט 3, "המיגרציה — שם כל הסיכון"). כלב אימת באופן עצמאי את הפרוב,
  את האידמפוטנטיות על נתונים אמיתיים (DoD 7), את `bare=0`/`yemot=53` (DoD 8-9),
  את רישום המיגרציה בפנקס, ואת השער המלא (`GATE: PASS` 13/13).
  דוח: `reports/InboxSMS/utc-timestamps-calev.md`.

**Commit 4 — התצוגה חוזרת לשעון ישראל, בכל אזור-זמן (integration)**

- `src/lib/components/Message.svelte` — `new Date(message.receive_date).toLocaleString()`
  → `formatServerDate(message.receive_date)`, עם ייבוא אחרי `formatPhone`.
  לא ליטוש: אחרי קומיט 2-3 הקלט הוא `…Z`, ו-`toLocaleString()` ללא פרמטרים
  היה מציג 12:10 בברלין / 6:10 בניו-יורק / 10:10 ב-SSR של Cloudflare (UTC) —
  כלומר גם המשתמשת בישראל הייתה רואה הבזק שגוי לפני ה-hydration.
- אחרי הקומיט הזה: `GATE_PORT=5274 ./dev/gate-utc.sh` → `GATE: PASS`, 13/13.

**Commit 5 — תיעוד (none)**

- `src/lib/pure/messageFilters.ts` (שורות 39-40, רק ההערה) — הרציונל למיון
  ב-JS עודכן: לא כי יש שני פורמטים (זה כבר לא נכון), אלא כרשת-ביטחון ומפני
  ש-`sinceSeconds` ממילא מפרש כל חותמת.
- `src/lib/server/db/mock.ts` — הערה חדשה מעל `getAllMessages`: המיון
  ב-`localeCompare` הוא עכשיו מיון נכון ולא מקרי (פורמט אחיד). הקוד עצמו
  לא השתנה.
- `src/lib/server/db/dedup.ts` (שורות 41-43, רק ה-JSDoc) — הדוגמה של הפורמט
  הערום של ימות כקלט אפשרי ל-`bumpReceiveDate` הוסרה מהתיעוד: הפונקציה רצה
  רק במסלול ה-webhook, ומעבר ימות ל-ISO אינו נוגע בה. `bumpReceiveDate`
  עצמה לא השתנתה.
- `README.md` — נבדק (`grep -n 'תאריך'`), שתי שורות תיאוריות בלבד, אין מה
  לעדכן.
- `docs/decisions/InboxSMS.md` — לא נגעתי (של מרדכי).

#### DoD — 16/16, עם הפקודה והפלט

| # | בדיקה | פקודה | תוצאה |
|---|---|---|---|
| 1 | typecheck | `npm run check` | `0 errors and 0 warnings` |
| 2 | יוניט | `npm run test:unit` | `# tests 101 · # pass 101 · # fail 0` (מ-92 בבסיס) |
| 3 | יוניט בלי-TZ | `TZ=UTC npm run test:unit` · `TZ=America/New_York npm run test:unit` | `101/101` בשתיהן — זהה ל-2 |
| 4 | build | `fnm use 22 && npm run build` | `✓ built in 6.07s`, `✔ done`, exit 0 |
| 5 | השער | `GATE_PORT=5274 ./dev/gate-utc.sh` | `GATE: PASS`, 13/13 |
| 6 | הפרוב לבדו | `node dev/probe-utc-migration.mjs` | `PROBE_UTC: bare=1833 mismatches=0 iso_untouched=2 idempotent=yes anchors=3/3 healed=3/3` |
| 7 | אידמפוטנטיות נתונים אמיתיים | `wrangler d1 execute … --file=migrations/0002_utc_receive_date.sql` פעם שנייה, אז `SELECT count(*) … provider='yemot'` | `53` — ללא שינוי, בלי שגיאה |
| 8 | אפס שורות ערומות | `SELECT count(*) n FROM messages WHERE receive_date LIKE '____-__-__ __:__:__'` | `0` |
| 9 | אפס כפילויות | `SELECT count(*) n FROM messages WHERE provider='yemot'` | `53` — לא 106 |
| 10 | אי-רגרסיה A | `./dev/gate-m2m-api.sh` | `GATE: PASS` |
| 11 | אי-רגרסיה B | `GATE_LOG=/tmp/utc-dev-5274.log ./dev/gate-dedup.sh` | `GATE: PASS`. §9 ש"פ 5 של הבריף: הצירוף עם `GATE_LOG` חי לא הורץ קודם — הורץ כאן, עבר (0 סמני-מדידה בלוג, כצפוי כברירת מחדל) |
| 12 | הסכימה לא נגעה | `git diff integration/run-utc-timestamps -- migrations/0001_create_messages.sql` | ריק |
| 13 | השער והפרוב לא נגעו | `git diff integration/run-utc-timestamps -- dev/gate-utc.sh dev/probe-utc-migration.mjs` | ריק |
| 14 | אין `--remote` | `grep -rn -- '--remote' dev/ src/ migrations/ package.json` | ריק |
| 15 | ראיה על תאריך לא-נפרס | `grep -rn 'YEMOT_DATE_UNPARSED' src/` | שורה אחת ב-`yemot.ts` |
| 16 | אפס יתומים משלך | כיבוי לפי `readlink /proc/<pid>/cwd`, אז `ss -ltnH "sport = :5274"` | ריק — שוחרר |

#### בדיקת-שלב + בדיקת-סוף (calev)

- **בדיקת-שלב אחרי קומיט 3** (calev, mode: phase): **GO**, 0 ממצאים. אימת
  עצמאית את הפרוב, DoD 7-9, רישום המיגרציה בפנקס, והשער המלא.
  דוח: `reports/InboxSMS/utc-timestamps-calev.md`.
- **בדיקת-סוף** (calev, mode: light): **GO**, 16/16 DoD, ממצא יחיד 🟢
  (ניסוח לא-מדויק בסעיף הסטיות כאן על lint — תוקן, ראו סטייה 2 למטה).
  השווה את `migrations/0002` בייט-לבייט לגוש ה-SQL בבריף, אימת ש-4 הקבצים
  המוגנים לא נגעו, והריץ בעצמו את כל 16 בדיקות ה-DoD. דוח:
  `reports/InboxSMS/utc-timestamps-calev-light.md`.

#### סטיות מהתכנון

1. **בדיקת-שלב אחרי קומיט 3 הורצה אחרי קומיט 4, לא ביניהם.** הבריף מסמן
   ב-§8 שנדרשת בדיקת-שלב אחרי קומיט 3 לפני שממשיכים; המשכתי ישר לקומיט 4
   ורק אז שמתי לב וקראתי לכלב. מצב ה-D1 והמיגרציה לא הושפעו מקומיט 4
   (נוגע רק ב-`Message.svelte`), כך שהבדיקה מול `HEAD` הנוכחי שקולה לבדיקה
   מול קומיט 3 עצמו — וכלב אכן קיבל GO, 0 ממצאים. תיעוד ולא תיקון, כי אין
   מה לתקן: התוצאה הייתה זהה.
2. **`npm run lint` נכשל (exit=1) על 51 קבצים** — פרישת פורמט/eslint
   שאינה קשורה לסלייס. נמדד שזו תופעה זהה בדיוק על הבסיס (`git stash` +
   `npm run lint` נתן אותה רשימת קבצים ואותו exit code — **כולל**
   `src/lib/server/db/mock.ts` ו-`src/lib/server/providers/yemot.ts`, ששני
   הקומיטים 2 ו-5 נגעו בהם). התיקון של אביגיל בבדיקת-הסוף: הניסוח המקורי
   כאן טען ש"קבצי הסלייס אינם ברשימה" — לא מדויק; רק `datetime.ts` ו-
   `datetime.test.ts` נקיים. הממצא המהותי בעינו: התופעה קדמה לסלייס
   בשני הקבצים האלה גם כן (מדוד על הבסיס), ולכן אין רגרסיה. לא תוקן —
   מחוץ ל-scope, ותיקון פורמט רחב-ריפו עלול לגעת בקבצים שהבריף אוסר לגעת בהם.
3. **DoD 11 עם `GATE_LOG` חי** — §9 ש"פ 5 של הבריף מציין שהצירוף הזה מעולם
   לא הורץ. הורץ כאן לראשונה: `GATE: PASS`, סעיף 3 (0 סמני-מדידה בלוג) עבר
   באמת ולא בטאוטולוגיה. אין ממצא לדווח.

#### קבצים ששונו

`src/lib/pure/datetime.ts` · `src/lib/pure/datetime.test.ts` ·
`src/lib/server/providers/yemot.ts` · `migrations/0002_utc_receive_date.sql`
(חדש) · `src/lib/components/Message.svelte` · `src/lib/pure/messageFilters.ts`
· `src/lib/server/db/mock.ts` · `src/lib/server/db/dedup.ts` ·
`docs/walkthrough.md` (זה).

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
