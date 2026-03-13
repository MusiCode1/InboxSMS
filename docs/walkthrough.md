# InboxSMS - יומן פיתוח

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
