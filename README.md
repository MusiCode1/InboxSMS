# פרוייקט InboxSMS - מערכת לניהול הודעות SMS נכנסות

## טכנולוגיות
- **Frontend Framework**: SvelteKit 2 עם Svelte 5
- **Styling**: TailwindCSS
- **Type Safety**: TypeScript
- **API Integration**: Server-Side API Calls
- **State Management**: Svelte 5 Runes ($state)
- **Authentication**: Form Actions + Server-Side Sessions
- **Session Storage**: Redis
- **Testing**: Playwright
- **Logging**: Pino

## מבנה הפרוייקט

### src/routes/+page.server.ts
מכיל את כל הלוגיקה של קריאות ה-API בצד שרת:
- `loginToApi()` - התחברות למערכת וקבלת טוקן
- `logoutFromApi()` - התנתקות מהמערכת
- `getMessagesFromApi()` - קבלת הודעות SMS
כל הפונקציות מתקשרות עם השרת בכתובת `https://www.call2all.co.il/ym/api/`

### src/lib/types.ts
הגדרות טיפוסים עבור TypeScript:
- `Message` - מבנה של הודעת SMS (תאריך, שולח, תוכן, נמען)
- `LoginResponse` - מבנה של תשובת שרת להתחברות
- `MessagesResponse` - מבנה של תשובת שרת לבקשת הודעות

### src/lib/components/
קומפוננטות משנה של האפליקציה:

#### LoginForm.svelte
קומפוננטת טופס התחברות:
- מציגה שדות שם משתמש וסיסמה
- תומכת ב-autocomplete
- מטפלת בשגיאות התחברות
- מעוצבת עם TailwindCSS

#### Message.svelte
קומפוננטה להצגת הודעת SMS בודדת:
- מקבלת כ-prop את פרטי ההודעה
- מציגה תאריך, שולח, תוכן ונמען
- מעוצבת עם TailwindCSS בצורה נקייה ומרווחת

#### MessageList.svelte
קומפוננטה להצגת רשימת הודעות:
- מקבלת כ-props את רשימת ההודעות ופונקציות לרענון והתנתקות
- מציגה כפתורי פעולה (רענון והתנתקות)
- מרנדרת את כל ההודעות באמצעות קומפוננטת Message

### src/routes/
הדפים והניתוב של האפליקציה:

#### +layout.svelte
תבנית הבסיס של האפליקציה:
- מייבאת את קובץ ה-CSS הראשי
- מגדירה את כיוון הטקסט לימין לשמאל (RTL)
- מגדירה צבע רקע בסיסי

#### +page.svelte
הדף הראשי של האפליקציה:
- מנהל את מצב ההתחברות באמצעות Form Actions
- מציג טופס התחברות או רשימת הודעות בהתאם למצב
- מטפל בשגיאות ומציג הודעות למשתמש

#### +page.server.ts
לוגיקת צד שרת:
- מנהל את קריאות ה-API
- מנהל את הסשן והטוקן
- מטפל בפעולות המשתמש (התחברות, התנתקות, רענון)

## ניהול State
- שימוש ב-$state של Svelte 5 לניהול משתנים ריאקטיביים:
  - `messages` - רשימת ההודעות
  - `error` - הודעות שגיאה
- שימוש בסשן בצד שרת לשמירת הטוקן

## פונקציונליות
1. **התחברות**:
   - טופס עם שדות שם משתמש וסיסמה
   - תמיכה ב-autocomplete
   - הצגת שגיאות התחברות
   - שמירת טוקן בסשן בצד שרת

2. **הצגת הודעות**:
   - טעינה אוטומטית בהתחברות
   - תצוגה מאורגנת ונקייה
   - מידע מלא על כל הודעה

3. **רענון הודעות**:
   - כפתור לטעינה מחדש
   - עדכון אוטומטי של התצוגה

4. **התנתקות**:
   - ניקוי טוקן וסשן
   - חזרה למסך התחברות

### src/lib/server/
שירותי צד שרת:

#### redis.ts
מודול התחברות ל-Redis:
- יצירת חיבור ל-Redis באמצעות Vercel KV
- ניהול החיבור והתאוששות משגיאות

#### session.ts
מודול ניהול סשנים:
- יצירת סשנים חדשים
- שמירה ושליפה של נתוני סשן
- ניקוי סשנים בהתנתקות

#### logger.ts
מודול לוגים עם Pino:
- רישום פעולות משתמש
- רישום שגיאות מערכת
- לוגרים ייעודיים לכל רכיב (auth, db, api, redis)
- פורמט מובנה ללוגים

### src/lib/utils/
כלי עזר:

#### forms.ts
עזרים לטיפול בטפסים:
- ולידציה של שדות
- טיפול בשגיאות
- עיבוד נתונים

## אבטחה
- קריאות API מתבצעות בצד שרת
- מערכת סשנים מבוססת Redis עם Vercel KV
- הפרדה בין אימות משתמש לטוקן API
- הצפנת סיסמה בתצוגה
- ניקוי נתונים בהתנתקות
- שכבת אבטחה נוספת עם שם משתמש וסיסמה למערכת
- לוגים מפורטים של פעולות משתמש

## עיצוב
- שימוש ב-TailwindCSS לעיצוב מודרני ונקי
- תמיכה מלאה בעברית ו-RTL
- ממשק משתמש אינטואיטיבי
- התאמה למובייל (responsive)

## הוראות הרצה

### סביבת פיתוח
1. התקנת תלויות: `npm install`
2. הרצת טסטים: `npm test`
3. הגדרת קובץ .env עם הפרטים הבאים:
   ```
   # API Credentials
   API_USERNAME=your_api_username
   API_PASSWORD=your_api_password

   # Client Credentials
   CLIENT_USERNAME=admin
   CLIENT_PASSWORD=123456

   # API URL
   API_URL=https://www.call2all.co.il/ym/api/
   ```
4. הרצת שרת פיתוח: `npm run dev`
5. גישה לאפליקציה בדפדפן: `http://localhost:5173`

## מיגרציות D1

### פיתוח מקומי
הרצת המיגרציות על מסד ה-D1 המקומי (בטוחה להרצה חוזרת):
```
npm run db:migrate:local
```

### ייצור
⚠️ **פעולה של בעל-החשבון בלבד. סוכן אינו מריץ אותה.**
נכון ל-2026-08-20, טבלת `messages` אינה קיימת בייצור. יש להריץ ידנית, אחרי merge:
```
wrangler d1 migrations apply sms-inbox-db --remote
```

## Worker הקליטה (`workers/ingest/`)

מאז `ingest-worker`, קליטת ה-SMS (webhook זדרמה + משיכת ימות + `scheduled()`
בקצב `*/5 * * * *`) רצה ב-Worker נפרד בשם `sms-inbox-ingest`, שהוא **הבעלים
היחיד** של אישורי הספקים. Pages ממשיך להגיש את הממשק ואת ה-API לסוכנים,
וקורא מ-D1 ישירות; לרענון חי הוא פונה ל-Worker דרך **Service Binding** פנימי
(`env.INGEST`, בקונפיג `services` ב-`wrangler.jsonc`). עד להחלפת כתובת ה-webhook
בממשק זדרמה, `src/routes/api/webhook/[provider]/+server.ts` נשאר פרוקסי שקוף —
מסירה שמגיעה ל-Pages מועברת פנימה ל-Worker ונשמרת.

אם ה-Worker נופל, הממשק **ממשיך להציג** מ-D1; רק הרענון החי נעצר (webhook
מחזיר תמיד `< 500`, גם כשה-Worker מת).

### הרצה מקומית — שני שרתים

צריך להרים גם את `vite dev` (Pages) וגם את ה-Worker, ושניהם מתוך אותה תיקייה:

```bash
npx wrangler dev -c workers/ingest/wrangler.jsonc \
  --persist-to "$PWD/.wrangler/state" \
  --env-file "$PWD/.env" \
  --test-scheduled
```

⚠️ **`--persist-to` ו-`--env-file` חייבים להיות נתיב מוחלט (`"$PWD/..."`).**
שני הדגלים נפתרים **יחסית לתיקיית הקונפיג** (`workers/ingest/`), לא ל-CWD —
נתיב יחסי גורם ל-Worker לכתוב ל-D1 מקומי אחר, או לעלות בלי משתני-הסביבה
בשקט (בלי אזהרה ובלי חריגה). ראו `dev/gate-ingest.sh` להרמה מלאה עם בחירת
פורטים.

### פריסה לייצור (Worker + Pages)

⚠️ **פעולה של בעל-החשבון בלבד. סוכן אינו מריץ אותה** — לא `wrangler deploy`,
לא `wrangler secret put/bulk`, שום דבר עם `--remote`. הסעיף הזה הוא ראנבוק,
לא הרשאה. **הסדר קבוע — Worker קודם, Pages אחריו**: ה-`services` binding
ב-`wrangler.jsonc` של Pages מצביע על Worker בשם `sms-inbox-ingest`, וחייב
שהוא כבר יתקיים בחשבון לפני שה-deploy של Pages מצליח.

1. **פרוס את ה-Worker:**
   ```
   npm run deploy:ingest
   ```
2. **הגדר את סודות ה-Worker — רשימה מפורשת, לא bulk:**
   ```
   npm run deploy:ingest-secrets
   ```
   מריץ `dev/deploy-secrets-ingest.sh`, שדוחף בנפרד (`wrangler secret put`,
   לא `bulk`) בדיוק את מה שה-Worker צריך: `ZADARMA_KEY`, `ZADARMA_SECRET`,
   `YEMOT_API_KEY`, `API_PASSWORD`, `API_KEY` (גם ב-Pages — אותו ערך, לאימות
   `/internal/*`), ו-`API_USERNAME` (לא סוד, אבל דרוש ל-`/internal/numbers`).

   🔴 **`ZADARMA_ALLOWED_IPS` אינו ברשימה, בכוונה.** ה-`.env` המקומי מחזיק ערך-
   פיתוח (`127.0.0.1,::1`) שדוחה **כל** מסירה אמיתית מזדרמה ב-401 — בלי 5xx,
   בלי שער שנופל, בלי קרון שנכשל, בלי שום סימן חוץ מהודעות שנעלמות. אם המשתנה
   מוגדר על ה-Worker נבדוק זאת: כל אימות-webhook כותב `WARN` ללוג כשהרשימה
   בפועל מכילה `127.0.0.1`/`::1` (`src/lib/ingest/zadarma.ts`, `hasLoopbackIP`).
   בייצור המשתנה צריך להישאר **לא-מוגדר** — הקוד נופל-אחורה ל-IPs האמיתיים של
   זדרמה (`ZADARMA_DEFAULT_ALLOWED_IPS`).
3. **פרוס את Pages** (רק אחרי ששני הצעדים הקודמים הצליחו):
   ```
   npm run deploy:pages
   ```
   (`npm run deploy:cloudflare` מריץ את שני הצעדים 1+3 בסדר הנכון בבת אחת —
   אבל **לא** את הגדרת הסודות, שלב 2, שנשאר ידני ומודע.)
4. **🔴 הסר את סודות-הספקים שכבר יושבים על Pages** מלפני `ingest-worker` —
   הם שייכים ל-Worker בלבד עכשיו:
   ```
   npx wrangler pages secret delete ZADARMA_KEY
   npx wrangler pages secret delete ZADARMA_SECRET
   npx wrangler pages secret delete YEMOT_API_KEY
   npx wrangler pages secret delete API_PASSWORD
   ```
   `npm run deploy:cloudflare-secrets` הישן (`wrangler pages secret bulk .env`)
   **חסום במכוון** — הוא היה דוחף את כל 14 המפתחות מ-`.env`, כולל ארבעת אלה,
   בחזרה ל-Pages. סודות ש-Pages כן צריך (`KV_*`, `CLIENT_USERNAME/PASSWORD`,
   `API_KEY`, `API_USERNAME`) — הגדירו אותם ידנית: `wrangler pages secret put <KEY>`.
5. **רק בסוף, כשהכל למעלה עובד:** החלף את כתובת ה-webhook בפאנל של זדרמה
   לכתובת של Pages בייצור. **זו פעולת-משתמשת מובהקת** — היא יוצאת מהריפו
   לגמרי, ואחריה כל מסירה אמיתית מתחילה לזרום. ודא **בלי סלאש-סופי** —
   `/api/webhook/zadarma/` נסבל ב-Worker (תוקן, ממצא 7), אבל אין סיבה
   להסתמך על זה בכתובת שמודבקת פעם אחת ונשארת.

## API לסוכנים (M2M)

שלושה אנדפוינטים למכונה-מול-מכונה — סוכן אוטומטי עם מפתח API, בלי דפדפן ובלי סשן:

| אנדפוינט | שיטה | מה הוא עושה |
|---|---|---|
| `/api/messages` | GET | הודעות משני הספקים, מסוננות ומעודכנות (עם חנק) |
| `/api/numbers` | GET | רשימת מספרי הטלפון הזמינים (ימות + זדרמה) |
| `/api/sync` | POST | משיכה **מכוונת** מכל הספקים אל D1, מתעלמת מהחנק |

### אימות

`Authorization: Bearer <API_KEY>` או `X-API-Key: <API_KEY>`. שרת בלי `API_KEY` מוגדר
מחזיר **503** (לא מעבר שקט). מפתח חסר/שגוי → **401**.

### `GET /api/messages` — פרמטרים

| פרמטר | משמעות | הערות |
|---|---|---|
| `dest` | מספר יעד | כל פורמט (מקומי/בינלאומי) — ההשוואה דו-כיוונית |
| `sender` | מספר שולח | כל פורמט. **לא** חיפוש טקסט חופשי |
| `since` | חלון בשניות אחורה מעכשיו | מספר שלם אי-שלילי |
| `limit` | מספר תוצאות מקסימלי | ברירת מחדל 100 |

**מקרי קצה:**
- `limit=0` הוא **אפס תוצאות**, ולא "בלי הגבלה".
- `since=0` מחזיר רשימה ריקה ("0 שניות אחורה" — אין חלון בכלל).
- מספר בלי אף ספרה ב-`dest`/`sender` (למשל `abc`) **נכשל סגור** ומחזיר רשימה ריקה,
  ולא את כל ההודעות.
- `since`/`limit` לא-תקינים (למשל `abc`, `-1`) מחזירים **400**.

**מבנה התשובה:**
```json
{
  "messages": [...],
  "count": 3,
  "total": 57,
  "synced": true,
  "fetchedAt": "2026-08-20T21:05:00.000Z",
  "errors": []
}
```

`synced`/`fetchedAt` הם מה שמאפשר לסוכן שממתין לקוד להבדיל בין "אין הודעה חדשה"
(`synced:false`, אין הודעה כי אין מה למשוך שוב) ל"לא נמשך כלום" (`synced:true`
אבל שום דבר לא הגיע). `errors` מכיל שגיאות ספק שלא הפילו את הבקשה כולה (`provider`+`message`).

**חנק המשיכה**: כל קריאה מנסה קודם למשוך מהספקים, אבל שתי קריאות בתוך
`REFRESH_THROTTLE_SEC` שניות (ברירת מחדל 5) מייצרות משיכה אחת בלבד — כדי שלא
להציף את ה-API של ימות ב-polling תכוף. **מקומית** (Miniflare, תהליך אחד) החנק
מדויק-לשנייה. **בייצור**, Cloudflare KV הוא consistent-eventually בין colos —
כלומר החנק שם הוא **best-effort**, לא מובטח לשנייה. שני מצבי הכשל שלו זולים:
משיכה עודפת, או תשובה ישנה בשנייה. זה תכנון, לא באג.

### `POST /api/sync`

משיכה **מכוונת** מכל הספקים אל D1 — **מתעלמת מהחנק** במכוון, ולכן מיועדת לקריאה
מתוזמנת (Worker עם cron, סלייס נפרד) ולא ל-polling מקרי.

```json
{ "inserted": 53, "fetchedAt": "2026-08-20T21:05:00.000Z", "errors": [] }
```

- `inserted` סופר **רק שורות חדשות** שנכנסו ל-D1 בקריאה הזאת — `0` הוא תשובה תקינה
  (לרוב אחרי הקריאה הראשונה, כי `INSERT OR IGNORE` לא סופר כפילויות).
- קריאה עם כותרת `Origin` שאינה זהה למקור האתר מקבלת **403** מ-`hooks.server.ts`
  (בדיקת CSRF ידנית שכל מסלול ה-UI עובר בה) — לפני הראוט ולפני בדיקת המפתח.
  `curl` ו-`fetch` שיוצא מ-Worker אינם שולחים `Origin`, ולכן המסלול המיועד עובד;
  אבל דפדפן ממקור אחר לא יוכל לקרוא לאנדפוינט הזה. זו השורה שתחסוך שעת דיבוג
  ל-Worker המתוזמן.

### `GET /api/numbers`

מחזיר `{ "numbers": ["0515131038", "0559661922"] }`. לא מסנכרן ואינו נחנק —
שואל את זדרמה על מספרים, לא על הודעות.

## טסטים
הפרויקט כולל מערכת טסטים מקיפה עם Playwright:

### tests/login.spec.ts
טסטים למערכת ההתחברות:
- בדיקת התחברות תקינה
- בדיקת שגיאות התחברות
- בדיקת התנתקות

### הרצת טסטים
- הרצת כל הטסטים: `npm test`
- הרצת טסט ספציפי: `npm test tests/login.spec.ts`
- הרצה במצב UI: `npm run test:ui`

### סביבת ייצור (Vercel)
1. הגדרת Vercel KV (Redis):
   - יצירת מופע Redis חדש ב-Vercel Dashboard
   - העתקת פרטי החיבור (URL ו-Token) למשתני הסביבה:
     ```
     KV_REST_API_URL=your_kv_url
     KV_REST_API_TOKEN=your_kv_token
     ```
2. העלאת הפרויקט ל-Vercel
3. הגדרת כל משתני הסביבה ב-Vercel Dashboard

## פרטי התחברות למערכת
- שם משתמש: admin
- סיסמה: 123456
