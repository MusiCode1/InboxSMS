# InboxSMS - יומן פיתוח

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
