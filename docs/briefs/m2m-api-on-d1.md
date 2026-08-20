# ‏סלייס `m2m-api-on-d1` — ‏בריף

> **‏תאריך**: 2026-08-20 · **‏גרסה**: r3
> **‏סוג מסמך**: ‏בריף ביצועי לסלייס
> **‏אימות אביגיל**: r1 🟡 (10 ‏ממצאים, 1 🔴) · r2 🟡 (10 ‏ממצאים, **‏אפס 🔴**) → ‏כולם הוטמעו ב-r3.
> ‏דוחות: `.../reports/InboxSMS/m2m-api-on-d1-avigail{,-r2}.md`. **Dispatch ‏מותר רק ב-verdict `READY`.**
> **Complexity**: 6/10 (verifier: light — `calev`)
> **‏תלויות (`depends_on`)**: `[]`
> **Base**: **‏קצה** ‏הענף `integration/run-m2m-api-on-d1` — ‏השתמש בשם הענף, ‏לא ב-hash.
> ‏(‏הבריף ‏והשער ‏המוקשח ‏מקומטים בו; ‏ה-hash ‏זז בכל תיקון-בריף.)
> **‏פקודת-המשימה**: `plans/missions/m2m-api-on-d1.md` — ‏קרא אותה, ‏היא הגבולות.
> **‏דוחות**: `/home/user/Projects/brief-driven-slices/main/reports/InboxSMS/`

---

## ‏מה השתנה ב-r2 (‏למי שקרא את r1)

| ‏ממצא אביגיל | ‏מה תוקן |
|---|---|
| 🔴 1 — ‏פורט 5273 ‏תפוס ‏ע"י שרת ‏יתום ‏שמרדכי ‏השאיר ‏מהרצת §0.6 | **‏התהליך ‏נהרג** (PID 1385085; `ss -ltnp` ‏מראה 5273/5274/5275 ‏פנויים). ‏בנוסף: §0 ‏מחייב ‏עכשיו **‏בדיקת-פורט ‏לפני ‏השקה** ‏ומגדיר ‏פורטי-גיבוי |
| 🟡 2 — ‏מוטציה M3 ‏מבטיחה ‏תוצאה ‏שלא ‏תתקבל | DoD 12 ‏נוסח ‏מחדש ‏לפי ‏**‏המדידה ‏של אביגיל**: ‏נופל ‏גם ‏מקומית (1 ‏נפילה) ‏וגם ‏ב-`TZ=UTC` (3) |
| 🟡 3 — DoD 18 ‏לא יכול ‏לעבור: `server_date` ‏מופיע ‏בהערות ‏של `datetime.ts` ‏שנגזר ‏כלשונו | ‏ה-grep ‏פוצל: ‏סמלי-קוד ‏בכל `src/`, ‏ו-`server_date` ‏רק ‏ב-`src/routes/` |
| 🟡 4 — DoD 11 (M2) ‏"‏מדוד ‏והדבק"‏ ‏אינו ‏יכול ‏להיכשל | ‏הוחזר ‏לניסוח ‏הנעול ‏של ‏פקודת-המשימה §8ב: **‏שורה ‏אחת ‏בדיוק** |
| 🟡 5 — ‏ה-delegate ‏ב-`utils/phone.ts` ‏משנה ‏התנהגות UI (`'Bit4U'` → `'04'`) | **‏שינוי-כיוון: ‏ה-delegate ‏בוטל.** `utils/phone.ts` ‏נשאר ‏כפי ‏שהוא, ‏עם ‏הערה ‏וטסט-פינים. ‏ראה §9 ‏ש"פ 2 |
| 🟡 6 — ‏עובדה 4 ‏הציגה ‏סיכום ‏כאילו ‏הוא ‏פלט ‏גולמי | ‏סומן ‏כסיכום, ‏עם ‏מבנה ‏התשובה ‏האמיתי (`info[]`, `number`) |
| 🟢 7-10 | ‏ענף-הגזירה ‏הוצמד ל-SHA · ‏אזהרת ‏`package-lock` ‏המיושנת ‏הוסרה · DoD 4 ‏מכבה ‏את ‏השרת ‏השני · ‏נוסף ‏סיכון ‏"‏חותמת ‏לפני ‏המשיכה"‏ |

## ‏מה השתנה ב-r3 (‏אחרי סבב אביגיל ‏שני — 10 ‏ממצאים, ‏אפס 🔴)

> ‏כל ‏עשרת ‏הממצאים ‏של r2 ‏ישבו ‏ב-**‏שלב ‏הסגירה** (§5 ‏ו-§0), ‏לא ‏בגוף ‏הסלייס. ‏שישה ‏מהם
> ‏נוצרו ‏ע"י ‏התיקונים ‏של r2 ‏עצמם. **‏כל ‏מתכון ‏שנוסף ‏ב-r3 ‏הורץ ‏ע"י ‏מרדכי ‏לפני ‏שנכתב.**

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🟡 1 — `kill $!` **‏אינו ‏משחרר ‏את ‏הפורט**: `npx` ‏מותיר ‏ילד ‏יתום (‏זה ‏מה ‏שייצר ‏את ‏ה-🔴 ‏של r1) | §0 ‏קיבל **‏מתכון ‏הרמה/‏כיבוי ‏מדוד**: ‏ה-PID ‏נלקח ‏מ-`ss` (‏המאזין ‏האמיתי), ‏והכיבוי ‏מאומת. ‏נמדד: ‏הריגת ‏המאזין ‏שחררה ‏את 5273 ‏ולא ‏השאירה ‏יתומים |
| 🟡 2 — DoD 4 ‏נכשל ‏כוזב: `sync:last` ‏שורד ‏על ‏**‏הדיסק** 60 ‏שנ' ‏גם ‏אחרי ‏שהשרת ‏מת | DoD 4 ‏מוחק ‏את ‏המפתח ‏לפני ‏המדידה. ‏נמדד: `wrangler kv key delete --local --binding SMS_INBOX` → ‏קריאה ‏הבאה `Value not found` |
| 🟡 3 — DoD 9 ‏דרך Playwright ‏מודד ‏את ‏**‏השרת ‏של ‏המשתמשת** (5173, `reuseExistingServer`), ‏והספק ‏פונה ל-`/messages` ‏שאינו ‏קיים | Playwright ‏**‏נאסר ‏מפורשות**. ‏במקומו ‏מתכון ‏שמודד ‏את ‏השרת ‏שלך ‏בפורט ‏מפורש — ‏הורץ ‏על ‏ה-base ‏והפלט ‏מודבק ב-DoD 9 |
| 🟡 4 — DoD 19 ‏משתמש ב-`$API_KEY` ‏שאינו ‏בסביבה ⇒ 401 ‏ו-`KeyError` | ‏טעינת `.env` ‏מפורשת + ‏פייתון ‏עמיד (`.get`) + ‏הדפסת ‏קוד HTTP |
| 🟡 5 — §9 ‏ש"פ 2 ‏טען ‏"‏אין ‏נתיב ‏שבו ‏השוואה ‏נוגעת ‏ב-`utils/`"‏ — `sms-service.ts:98` ‏עושה ‏בדיוק ‏זאת | ‏הטענה ‏תוקנה ‏ל**‏אבחנה ‏האמיתית**: ‏סימטרי (‏אותו ‏מנרמל ‏בשני ‏הצדדים) ‏מותר; ‏שאילתה-מול-מאוחסן ‏אסור. ‏נוספה ‏הערת-‏**‏זוגיות** ‏ב-`groupMessagesByPhone` |
| 🟡 6 — ‏ההערה ‏הנגררת `// ← ‏ללא ‏שינוי` ‏שוברת ‏את ‏"‏בית-בית"‏ ‏של DoD 17(‏ב) | ‏הוסרה ‏מבלוק ‏הקוד |
| 🟢 7-10 | ‏מחרוזות ‏TAP ‏סומנו ‏כפלט **node 22** · `$PORT` ‏תוקן ל-**4213** · ‏סטיית M1 ‏מ-§8ב ‏**‏מוצהרת** · §6 ‏מוספר ‏מחדש |

---

## §0 — Pre-flight

### ‏תלויות

‏אין. `depends_on: []`. ‏הסלייס בנוי ישירות על ענף-ההרצה.

### Worktree

```bash
cd /home/user/Projects/InboxSMS
git worktree add .worktrees/m2m-api-on-d1 -b slice/m2m-api-on-d1 integration/run-m2m-api-on-d1
cd .worktrees/m2m-api-on-d1

# 1. .env אינו ב-git ⇒ אינו קיים ב-worktree חדש. השער לא יעבוד בלעדיו.
ln -s ../../.env .env

# 2. node_modules — חובה Node 22 (`.npmrc` מכיל engine-strict=true)
eval "$(fnm env --shell bash)"; fnm use 22
npm install                      # fallback מותר: ln -s ../../node_modules node_modules (תעד כסטייה)
```

> ⚠️ `.env` **‏מכיל אישורים אמיתיים של המשתמשת** (‏כולל מפתחות זדרמה שסובבו היום).
> ‏אל תדפיס את תוכנו, ‏אל תעתיק ממנו ערכים לקוד/‏לוגים/‏דוחות, **‏ואל תערוך אותו** —
> ‏הוא symlink ‏לקובץ האמיתי. ‏כל knob ‏שאתה צריך לשנות ‏מועבר **‏כמשתנה-סביבה בהשקה**
> (‏ראה §0.5 ‏עובדה 12: `process.env` ‏גובר על `.env` ‏ב-`vite dev`).
>
> `.wrangler/state` ‏הוא **‏פר-worktree** (‏עובדה 11) ⇒ ‏ה-D1 ‏המקומי שלך ‏מתחיל ריק.
> ‏אל תיבהל מ-`no such table: messages` — ‏השער בונה את הסכימה לבד בהכנה.

### ‏גרסת Node

‏ברירת המחדל במכונה: **Node 25.9.0**. `npm run build` (adapter-cloudflare) ‏נופל תחתיה.

```bash
eval "$(fnm env --shell bash)"; fnm use 22    # → v22.23.2
```

`npm run check` ‏ו-`node --test` ‏עובדים בשתי הגרסאות; `npm run build` ‏דורש 22.

### ‏איך להריץ

| ‏מה | ‏פקודה | ‏הערות |
|---|---|---|
| ‏שרת פיתוח | `NODE_OPTIONS=--dns-result-order=ipv4first npx vite dev --port 5273 --strictPort` | **‏מתוך ה-worktree**. ‏לא 5173 — ‏תפוס |
| ‏שער | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | ‏טוען `.env` ‏לבד; ‏בונה סכימה ‏ומנקה ‏לבד |
| ‏שער הסלייס הקודם (‏רגרסיה) | `GATE_PORT=5273 ./dev/gate-webhook.sh` | ‏חייב להישאר PASS |
| typecheck | `npm run check` | ‏בסיס נקי: **0 errors, 0 warnings** (‏עובדה 9) |
| ‏יוניט | `npm run test:unit` · ‏וגם `TZ=UTC npm run test:unit` | ‏בסיס: **17 pass** (‏עובדה 9) |
| build | `fnm use 22 && npm run build` | exit 0 |
| ‏שאילתת D1 | `npx wrangler d1 execute sms-inbox-db --local --command="…"` | **‏רק `--local`** |

> `NODE_OPTIONS=--dns-result-order=ipv4first` — **‏השאר אותו**, ‏הוא ביטוח זול. ‏אבל
> ‏**‏אל תאבחן** ‏כשל דרכו: ‏נמדד היום (‏עובדה 10) ‏שימות עונה `OK` ‏גם בלעדיו ‏וגם עם
> `ipv6first`. ‏אם ימות נכשלת — ‏הסיבה אחרת, ‏חפש אותה.

### ‏פורטים ותהליכים — ‏גבול קשיח

| ‏פורט | ‏מי | ‏מה מותר |
|---|---|---|
| 4000 | ‏תהליך של סוכן אחר | **‏לא לגעת. ‏לא להרוג. ‏לא לתפוס.** |
| **4213** | ‏תהליך `bun` ‏של סוכן אחר. **‏גם הערך של `$PORT` ‏בסביבה** (‏נמדד ‏ב-r3; ‏פקודת-המשימה ‏אמרה 4212 — ‏הערך ‏זז, ‏ו-4212 ‏פנוי ‏עכשיו) | ‏לא לגעת |
| 5173 | `vite dev` ‏של המשתמשת | ‏לא להרוג. ‏אל תשתמש בו |
| **5273** | ‏שלך | ‏השקה והריגה של ה-PID ‏שלך בלבד |
| **5274** | ‏שלך, ‏לשרת-המשנה של DoD 3 ‏ו-4 | ‏כנ"ל |
| 5275, 5276 | ‏גיבוי — ‏שלך | ‏אם ‏אחד ‏מהשניים ‏למעלה ‏תפוס |

#### 🔴 ‏הרמה ‏וכיבוי ‏של ‏שרת — **‏השתמש ‏במתכון ‏הזה, ‏לא ‏ב-`$!`**

**‏העובדה ‏שמאחוריו (‏נמדדה ‏פעמיים)**: `npx vite dev` ‏מריץ **‏שני** ‏תהליכים — ‏עטיפת `npx`
‏והילד ‏שמאזין ‏בפועל. `kill $!` ‏הורג ‏רק ‏את ‏העטיפה; ‏הילד ‏מאומץ ‏ע"י init (`ppid=1`)
**‏וממשיך ‏להחזיק ‏את ‏הפורט**. ‏כך ‏בדיוק ‏נוצר ‏השרת ‏היתום ‏שאביגיל ‏תפסה ‏ב-r1.

```bash
# --- ‏הרמה --------------------------------------------------------------
P=5273
ss -ltnp | grep -q ":$P " && { echo "‏$P ‏תפוס — ‏עבור ל-5275/5276. ‏אל ‏תהרוג ‏תהליך ‏זר."; }
eval "$(fnm env --shell bash)"; fnm use 22
NODE_OPTIONS=--dns-result-order=ipv4first npx vite dev --port $P --strictPort > /tmp/vite-$P.log 2>&1 &
sleep 10
# ‏ה-PID ‏שמחזיק ‏את ‏הפורט ‏באמת — ‏לא `$!`
ss -ltnpH "sport = :$P" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u > /tmp/vite-$P.pids
cat /tmp/vite-$P.pids
curl -s -o /dev/null -w 'root=%{http_code}\n' -m 20 "http://localhost:$P/"     # ‏דרוש 200

# --- ‏כיבוי -------------------------------------------------------------
xargs -r kill < /tmp/vite-$P.pids; sleep 3
ss -ltnp | grep -q ":$P " && echo "‏עדיין ‏תפוס — ‏הרוג ‏את ‏שאר ‏ה-PIDs ‏שב-/tmp/vite-$P.pids" \
                          || echo "‏פורט $P ‏שוחרר"
```

**‏מדידת ‏מרדכי ‏על ‏המתכון ‏הזה** (‏על ‏ה-base): ‏הרמה → `pid 1431633` · `root=200` ·
‏כיבוי → `‏פורט 5273 ‏שוחרר` · `ps` ‏אחרי ‏זה: ‏אין ‏תהליכי `vite` ‏שלי. **‏אפס ‏יתומים.**

> ‏אם ‏פורט ‏תפוס ‏ע"י ‏תהליך ‏**‏שלא ‏אתה ‏השקת** — ‏אל ‏תהרוג. ‏עבור ‏ל-5275/5276
> ‏ועדכן ‏גם ‏את `GATE_PORT` ‏בהתאם. ‏שרת ‏זר ‏שעונה ‏על ‏אותו ‏פורט ‏נותן ‏שער
> ‏"‏אדום ‏אמין-למראה"‏ ‏שמודד ‏קוד ‏אחר — ‏אותה ‏מלכודת ‏של `$PORT`.

> ❌ **`pkill` / `killall` ‏אסורים לחלוטין.** ‏שמור PID ‏בהשקה והרוג רק אותו.
> ❌ `$PORT` = **`4213`** ‏בסביבה (`echo $PORT` — ‏נמדד). ‏השער משתמש ב-`GATE_PORT` ‏בדיוק ‏בגלל ‏זה.
> **‏אל תחזיר ל-`PORT`.**

### ‏אילוצים בלתי-ניתנים למשא-ומתן (‏פקודת-המשימה §3)

1. **‏אין `--remote`.** ‏אף פקודת `wrangler` ‏שנוגעת בייצור.
2. **`API_KEY` ‏לא מוגדר ⇒ `503`**, ‏לא מעבר שקט. ‏שרת בלי מפתח אינו שרת פתוח.
3. **D1 ‏נשאר מקור האמת.** ‏אסור להחזיר תוצאה שנשענת ‏רק ‏על משיכה חיה: ‏הודעות זדרמה
   ‏קיימות **‏רק** ‏ב-D1 (`zadarma.ts:61` — `fetchMessages()` ‏מחזירה `[]`, push-only),
   ‏וימות מחזירה ‏חלון ‏של 100 (`yemot.ts:78`).
4. **‏אל תיגע ב-`src/lib/pure/zadarma-signature.ts`** — ‏הנתיב הנחתם כולל `/v1`.

### Reading list

**must-read**: `plans/missions/m2m-api-on-d1.md` · `dev/gate-m2m-api.sh` (‏הוקשח ורץ — §0.6) ·
`src/lib/server/sms-service.ts` · `src/lib/server/kv/{types,cloudflare,mock,index}.ts` ·
`src/lib/server/db/{index,types,d1}.ts` · `src/lib/server/providers/{yemot,zadarma}.ts` ·
`src/hooks.server.ts` · `src/lib/types.ts`

**‏קוד לגזירה** — ‏מענף `slice/inboxsms-m2m-api`, **‏מוצמד ל-`6f64dc3`**:
`git show 6f64dc3:<path>`. ‏הענף ‏**‏מקומי בלבד** (‏אינו ‏על remote); ‏אם ‏ה-SHA ‏אינו ‏קיים
‏אצלך — **‏עצור ‏ושאל ‏את מרדכי** (§7), ‏אל ‏תכתוב ‏אותם ‏מחדש ‏מהזיכרון. ‏הקבצים:
`src/lib/server/apiKeyAuth.ts` · `src/lib/server/queryParams.ts` · `src/lib/pure/phone.ts` +
`phone.test.ts` · `src/lib/pure/datetime.ts` + `datetime.test.ts`

> 🔴 **‏אל תעתיק ראוטים מהענף ההוא ‏ואל תעתיק את `messageFilters.ts` ‏שלו** — ‏הם עובדים
> ‏על מודל נתונים אחר (`EnrichedMessage` ‏עם `phone`/`dest`/`server_date`/`accountId`,
> ‏שנשלף מ-API ‏חי ‏בלי D1). ‏כאן המודל הוא `StoredMessage` (`source`/`destination`/
> `receive_date`/`provider`/`id`/`created_at`) ‏מתוך D1. ‏העתקה = ‏שדות שאינם קיימים.

---

## §0.5 — ‏עובדות מעוגנות

> ‏כל שורה כאן ‏הורצה במכונה הזאת ב-2026-08-20 ‏על `74032cf` (‏קצה ענף-ההרצה) ‏ע"י מרדכי.
> ‏הפקודה והפלט מובאים כלשונם. **‏מה שאין כאן — ‏אינו עובדה, ‏גם אם הוא נשמע סביר.**

| # | ‏טענה | ‏הפקודה | ‏הפלט |
|---|---|---|---|
| 1 | ‏השער אדום על ה-base — **‏כל 30 ‏השורות** | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | ‏כל השורות `✗` ‏עם `404`/`ERR`/`no` · `GATE: FAIL` · exit 1 (‏הפלט המלא ב-§0.6) |
| 2 | 🔴 **Cloudflare KV ‏דוחה `expirationTtl < 60`** — ‏גם מקומית | (‏א) `npx wrangler kv key put --local --binding SMS_INBOX ttlprobe hello --ttl 5` · (‏ב) `miniflare` ‏ישירות: `kv.put('k','v',{expirationTtl:5})` ‏ואז `60` | (‏א) `KV PUT failed: 400 Invalid expiration_ttl of 5. Expiration TTL must be at least 60.` · (‏ב) `ttl=5 → THROW: KV PUT failed: 400 Invalid expiration_ttl of 5…` · `ttl=60 → OK` |
| 3 | `vite dev` ‏בוחר **D1 ‏אמיתי ו-KV ‏אמיתי** (miniflare), ‏לא Mock | ‏הרצת `vite dev` ‏ו-`grep` ‏בלוג | `DB: שימוש ב-Cloudflare D1` · `KV: שימוש ב-Cloudflare KV` |
| 4 | ‏זדרמה עונה, ‏ומחזירה **‏מספר אחד** | `buildSignedRequest('/v1/direct_numbers/')` ‏עם אישורי `.env` | `HTTP 200` · **‏סיכום ‏שחושב ‏בסקריפט-הבדיקה** (‏לא ‏גוף ‏גולמי): `{"status":"success","count":1,"numbers":["972559661922"]}`. **‏גוף ‏התשובה ‏האמיתי**: `{"status":…, "info":[{…, "number":"972559661922"}]}` — ‏אין ‏בו `count`/`numbers`; ‏הפרסר ‏קורא `data.info` ‏ו-`n.number` (`zadarma.ts:47-51`) |
| 5 | `API_USERNAME` (‏מספר ימות) = `0515131038` ⇒ `getAvailablePhoneNumbers()` = **2** | ‏קריאת `.env` ‏ו-`sms-service.ts:68-83` | `['0515131038','0559661922']` ‏אחרי `formatPhone` |
| 6 | 🔴 **‏ימות מחזירה 53 ‏הודעות אמיתיות, ‏כולן ליעד `972515131038`** | `POST GetIncomingSms {token, limit:100}` | `responseStatus= OK` · `rows= 53` · `KEYS of row[0]: ['source','destination','message','receive_date']` · `destination values (unique): ['972515131038']` |
| 7 | `receive_date` ‏של ימות הוא **‏פורמט ערום ‏בלי אזור זמן** | ‏אותה קריאה | `['2026-08-16 13:10:02', '2026-07-12 19:50:20', …]` — ‏ואילו זדרמה כותבת ISO ‏עם `Z` (`zadarma.ts:154`) |
| 8 | 🔴 **‏פרסינג נאיבי של הפורמט הערום סוטה ב-3 ‏שעות בין המכונה לבין ריצת ייצור** | `node -e "new Date('2026-08-16 13:10:02').toISOString()"` ‏עם TZ ‏שונה | ‏מקומי (`Asia/Jerusalem`): `2026-08-16T10:10:02.000Z` · `TZ=UTC`: `2026-08-16T13:10:02.000Z` |
| 9 | ‏בסיס נקי | `npm run check` · `npm run test:unit` (**Node 22**) | `0 errors and 0 warnings` · `# pass 17 # fail 0`. ‏תחת Node 25 ‏אותו ‏מצב ‏מודפס `ℹ pass 17 ℹ fail 0` — ‏הפורמט ‏שונה, ‏המצב ‏זהה |
| 10 | **‏ימות נגישה מכאן גם בלי `ipv4first`** — ‏גם `ipv6first` ‏עובד | ‏אותה קריאה ב-3 ‏סדרי-DNS · `getent ahosts www.call2all.co.il` | ‏שלושתם `responseStatus= OK · rows= 53` · `2a13:8140:1::30` ‏ו-`62.90.75.49` |
| 11 | `.wrangler/state` ‏הוא **‏פר-worktree** | ‏בדיקת ה-sqlite ‏בשני עצי-עבודה | ‏עותק ראשי: `['sqlite_sequence','_cf_METADATA','d1_migrations']` — **‏בלי `messages`** · worktree ‏של הסלייס הקודם: **‏עם** `messages` |
| 12 | ‏ב-`vite dev`, **`process.env` ‏גובר על `.env`** ⇒ knob ‏בהשקה עובד | ‏קריאת קוד: `kit/src/exports/vite/utils.js:60-68` → `loadEnv(mode, dir, '')`; `vite/dist/…:34926-34930` | `for (const key in process.env) { … env[key] = process.env[key]; }` — ‏אחרי טעינת הקובץ ⇒ ‏גובר |
| 13 | `migrations apply` **‏אינו** ‏משחזר טבלה שנמחקה; `execute --file` ‏כן | ‏על עותק שבו `d1_migrations` ‏רשומה ‏אך הטבלה חסרה | `✅ No migrations to apply!` ‏ואז `no such table: messages: SQLITE_ERROR` · ‏ואז `execute --file` → exit 0 ‏והטבלה קיימת |
| 14 | ‏ההזרעה דרך ה-webhook ‏החתום עובדת ‏ומגיעה ל-D1 | ‏השער (‏שורת ההזרעה) ‏ואז `SELECT destination, count(*) …` | `[{'destination': '972515131038', 'n': 1}, {'destination': '972559661922', 'n': 1}]` |

### ‏המסקנה המחייבת ‏מ-2, ‏מ-6 ‏ומ-8

- **‏עובדה 2 ‏מפריכה את המנגנון שפקודת-המשימה §8א ‏תיארה מילולית** ("‏ה-TTL ‏עצמו הוא החנק",
  ‏ברירת מחדל 5 ‏שניות). `CloudflareKV.set(key, value, 5)` ‏**‏זורק**. ‏ראה §9 ‏ש"פ 1 —
  ‏המנגנון שנבחר משרת ‏בדיוק ‏את אותה מטרה ‏ומקיים את §6.1 ‏של פקודת-המשימה.
- **‏עובדה 6 ‏מפריכה שורת-שער** ‏שהייתה בגרסה המקורית של השער (`dest=972515131038` → 1):
  ‏אחרי הסנכרון הראשון ‏יש שם 54 ‏הודעות. ‏השער תוקן — §0.6.
- **‏עובדה 8 ‏אומרת שבאג-אזור-הזמן ‏אינו נראה במכונה הזאת** (TZ=Asia/Jerusalem) ‏ומופיע
  ‏רק בייצור (Workers = UTC). ‏לכן הכיסוי שלו הוא `TZ=UTC npm run test:unit` — DoD 6 ‏ו-‏מוטציה M3.

---

## §0.6 — ‏השער: ‏מה תוקן בו, ‏ולמה ‏הוא אדום כמו שצריך

`dev/gate-m2m-api.sh` **‏הוקשח ע"י מרדכי ‏והורץ** ‏לפני כתיבת הבריף. ‏הוא מקומט בענף-ההרצה.
**‏אליעזר: ‏אל תכתוב שער חדש ‏ואל תשכתב את הקיים.** ‏אם שורה נראית לך שגויה — §7.

| # | ‏הפגם בגרסה המקורית | ‏מה נעשה | ‏הראיה |
|---|---|---|---|
| 1 | `dest=972515131038` ‏ציפה ל-1 ‏הודעה — **‏בלתי-אפשרי** ‏אחרי סנכרון ימות | ‏כל ספירה עברה ל**‏ספירה ממוקדת לפי טקסט-probe** (`jt`), ‏עם `nonce` ‏לכל ריצה | ‏עובדה 6 |
| 2 | ‏בלי הכנה: ‏ב-worktree ‏חדש ‏אין טבלה ⇒ ‏ההזרעה נופלת ‏בשקט | ‏הכנה: `d1 execute --file=migrations/0001…` (‏אידמפוטנטי) + `DELETE … LIKE 'gate %'` | ‏עובדות 11, 13 |
| 3 | ‏שרת שלא עלה נספר כ-FAIL (‏באג-רפאים) | preflight `zd_echo` + ‏בדיקת `SECRET`/`KEY` + ‏קוד-הזרעה ⇒ `GATE: ERROR`, exit **2** | ‏מבנה `gate-webhook.sh` |
| 4 | ‏סעיף החנק נבדק ‏מיד ‏אחרי ‏עשרות קריאות ⇒ ‏"‏קריאה ראשונה מושכת"‏ ‏נכשלה ‏מתזמון | `sleep "$WAIT"` ‏לפני המדידה; `WAIT = REFRESH_THROTTLE_SEC + 2` | ‏היגיון + ‏הרצה |
| 5 | ‏הזרעה חוזרת ‏נבלעת ‏בחלון-הדדופ (10 ‏דק') ‏של הסלייס הקודם | `nonce` ‏בטקסט ‏+ ‏ניקוי `'gate %'` ‏בהכנה | ‏הסלייס הקודם |
| 6 | `synced`/`fetchedAt` ‏נבדקו ‏רק ‏כערכים בודדים | ‏נוספו: `fetchedAt` **‏קפוא** ‏בזמן חנק, **‏ומתקדם** ‏אחרי פקיעה | — |
| 7 | ‏לא נבדק ש-`sender` ‏מנורמל דו-כיוונית, ‏ולא ש-`since` ‏עובד | ‏נוספו 2 ‏שורות `sender` ‏ו-5 ‏שורות `since` (‏כולל שורה ‏ישנה ‏בפורמט ‏הערום ‏של ימות) | ‏עובדה 7 |
| 8 | `/api/numbers` ‏נבדק ‏רק ‏בספירה (2 ‏"‏במקרה"‏ ‏אפשרי) | ‏נוסף: ‏הרשימה ‏מכילה ‏את שני המספרים ‏בשמם; ‏ונוסף 401 ‏ל-`/api/numbers` | ‏עובדות 4, 5 |

**‏הרצה על ה-base** (`74032cf`, ‏שרת פיתוח על 5273) — **‏הפלט המלא, ‏כלשונו**:

```
PORT=5273 · ZADARMA_SECRET len=20 · API_KEY len=15 · THROTTLE=5s · WAIT=7s · RUN=1394193
--- הזרעה: שתי הודעות טריות לשני יעדים + שורה ישנה בפורמט ימות ---
--- 1. אימות ---
    ✗ בלי מפתח → 401                      404 (צפוי 401)
    ✗ מפתח שגוי → 401                    404 (צפוי 401)
    ✗ X-API-Key תקין → 200                   404 (צפוי 200)
    ✗ Bearer תקין → 200                      404 (צפוי 200)
    ✗ numbers דורש מפתח → 401            404 (צפוי 401)
--- 2. /api/numbers ---
    ✗ שני מספרים                          ERR (צפוי 2)
    ✗ כולל מספר ימות                   ERR (צפוי yes)
    ✗ כולל מספר זדרמה                 ERR (צפוי yes)
--- 3. /api/messages וסינון ---
    ✗ כל ההודעות ≥ 3                    no (צפוי yes)
    ✗ dest מקומי מוצא בינלאומי    ERR (צפוי 1)
    ✗ dest אינו דולף ליעד אחר       ERR (צפוי 0)
    ✗ dest בינלאומי                        ERR (צפוי 1)
    ✗ dest בלי ספרות → נכשל סגור ERR (צפוי 0)
    ✗ sender מקומי מוצא בינלאומי  ERR (צפוי 1)
    ✗ sender אינו דולף לשולח אחר   ERR (צפוי 0)
--- 4. חלון זמן (since = שניות אחורה) ---
    ✗ since=120 מכיל את הטרייה         ERR (צפוי 1)
    ✗ since=120 מוציא את הישנה         ERR (צפוי 0)
    ✗ בלי since — הישנה מוחזרת     ERR (צפוי 1)
    ✗ since=abc → 400                            404 (צפוי 400)
    ✗ since=-1 → 400                             404 (צפוי 400)
--- 5. סמנטיקת limit ---
    ✗ limit=0 הוא אפס                        ERR (צפוי 0)
    ✗ limit=1 הוא אחד                        ERR (צפוי 1)
    ✗ limit=abc → 400                            404 (צפוי 400)
    ✗ limit=-1 → 400                             404 (צפוי 400)
--- 6. חנק המשיכה מהספקים ---
    ✗ קריאה ראשונה מושכת           ERR (צפוי True)
    ✗ קריאה מיָדית נחנקת           ERR (צפוי False)
    ✗ התשובה נושאת fetchedAt            no (צפוי yes)
    ✗ fetchedAt קפוא בזמן חנק           no (צפוי yes)
    ✗ אחרי פקיעת החנק — מושכת שוב ERR (צפוי True)
    ✗ fetchedAt התקדם                         no (צפוי yes)
GATE: FAIL
```

> **‏שקיפות**: ‏בהרצה הראשונה ‏שורת "`fetchedAt` ‏קפוא"‏ ‏הייתה **‏ירוקה על ה-base** — ‏כי
> `ERR = ERR`. ‏שורת-שער שאינה יכולה להיכשל היא באג בשער; ‏היא תוקנה (`[ "$F1" != ERR ]`)
> ‏והשער הורץ שוב. ‏הפלט למעלה הוא ‏ההרצה ‏שאחרי ‏התיקון, ‏מודבק ‏כלשונו ‏מ-`GATE_EXIT=1`:
> **30 ‏שורות, ‏כולן אדומות.**

---

## §1 — ‏מטרה

‏סוכן אוטומטי ‏עם מפתח API ‏קורא `GET /api/messages` ‏ומקבל ‏את ההודעות ‏של **‏שני** ‏הספקים
‏מ-D1 — ‏מסוננות לפי `dest` / `sender` / `since` / `limit`, ‏כאשר `dest=0559661922`
‏**‏מוצא** ‏הודעה שנשמרה כ-`972559661922` ‏ולהפך. ‏כל קריאה מנסה ‏קודם ‏למשוך מהספקים,
‏אבל **‏שתי קריאות בתוך `REFRESH_THROTTLE_SEC` ‏שניות ‏מייצרות משיכה אחת** — ‏והתשובה
‏אומרת ‏במפורש ‏מה קרה (`synced`, `fetchedAt`), ‏כדי שהסוכן ‏יבחין בין ‏"‏אין הודעה חדשה"‏
‏ל"‏לא נמשך כלום"‏. ‏בלי מפתח — 401; ‏בלי `API_KEY` ‏בשרת — 503.

---

## §2 — Scope

| ‏פיצ'ר | ‏כן/‏לא | ‏לאן |
|---|---|---|
| `GET /api/messages` · `GET /api/numbers` | ✅ | ‏הסלייס הזה |
| `API_KEY` — Bearer ‏או `X-API-Key`; ‏חסר-בשרת → 503 | ✅ | ‏הסלייס הזה |
| ‏חנק המשיכה מעל `KVStore` ‏הקיים + `REFRESH_THROTTLE_SEC` | ✅ | ‏הסלייס הזה |
| ‏סינון `dest`, `sender`, `since`, `limit` | ✅ | ‏הסלייס הזה |
| ‏נרמול טלפונים דו-כיווני (`pure/phone.ts`) | ✅ | ‏הסלייס הזה |
| ‏פרסינג חותמות-זמן בלי תלות ב-TZ (`pure/datetime.ts`) | ✅ | ‏הסלייס הזה — ‏עובדות 7-8 |
| ‏שינוי **‏ממשק** `KVStore` (`get/set/del`) | ❌ | ‏אסור — ‏פקודת-המשימה §6.1 |
| ‏שינוי `MessageStore` ‏או ‏הסכימה | ❌ | ‏אין צורך. ‏אל תיגע |
| ‏שינוי מסלול ה-UI (`+page.server.ts`, ‏קומפוננטות, `utils/phone.ts`) | ❌ | **‏אפס ‏שינוי ‏התנהגותי.** ‏רק ‏הערה ‏וטסט-פינים (§9 ‏ש"פ 2) |
| ‏שינוי התנהגות `refreshMessages()` | ❌ | ‏רק ‏חילוץ `pullProviders()` — ‏אותה התנהגות ‏בדיוק |
| endpoint ‏ייעודי ל-OTP | ❌ | ‏מחוץ ל-scope (‏פקודת-המשימה §2) |
| ‏סנכרון מתוזמן (Cron) | ❌ | ‏מחוץ ל-scope — §5ב |
| ‏חיפוש טקסט חופשי / ‏עימוד | ❌ | ‏מחוץ ל-scope |
| ‏משתמשים, ‏תפקידים, ‏מפתח-לכל-סוכן | ❌ | ‏מחוץ ל-scope |
| ‏הרצת מיגרציה ‏בייצור / ‏פתיחת ACL ‏בימות | ❌ | ‏פעולות של המשתמשת — §5ב |

---

## §3 — ‏דיאגרמה

```
  GET /api/messages?dest=…&sender=…&since=…&limit=…
        │  Authorization: Bearer <API_KEY>   |   X-API-Key: <API_KEY>
        ▼
  ┌──────────────────────────────────────────────┐
  │ assertApiKey(request)      ← server/apiKeyAuth│  ‏אין API_KEY ‏בשרת → 503
  │   └─ checkApiKey(...)      ← pure/apiKey.ts   │  ‏מפתח שגוי/‏חסר  → 401
  └───────────────┬──────────────────────────────┘
                  ▼
  ┌──────────────────────────────────────────────┐
  │ nonNegativeIntParam(since) · (limit)          │  `abc` / `-1` → 400   ← ‏לפני המשיכה!
  └───────────────┬──────────────────────────────┘
                  ▼
  ┌──────────────────────────────────────────────┐        ┌───────────────────────────┐
  │ syncThrottled()            ← server/sync.ts   │───────▶│ KVStore (‏ממשק ‏לא ‏משתנה)   │
  │   last = kv.get('sync:last')                  │        │  get / set(key,val,ttl)    │
  │   isThrottled(last, now, sec) ← pure/throttle │◀───────│  ttl = max(sec, 60)  🔴     │
  │     ├─ ‏כן  → { synced:false, fetchedAt:last } │        │  (KV ‏דוחה ttl<60 — ‏עובדה 2)│
  │     └─ ‏לא  → pullProviders()                  │        └───────────────────────────┘
  │              kv.set('sync:last', now, ttl)    │
  │              { synced:true, fetchedAt:now }   │
  └───────────────┬──────────────────────────────┘
                  │  pullProviders() ← ‏חולץ ‏מ-refreshMessages, ‏אותה התנהגות
                  ▼
        ┌─────────────────────┐        ┌──────────────────────────┐
        │ YemotProvider       │        │ ZadarmaProvider          │
        │ fetch → 53 ‏שורות    │        │ fetchMessages() = []  ‏🔴 │
        │ insertMessages()    │        │ ‏מגיע ‏רק ‏דרך ה-webhook    │
        └──────────┬──────────┘        └──────────┬───────────────┘
                   └────────────┬─────────────────┘
                                ▼
                   ┌─────────────────────────────┐
                   │ D1 — **‏מקור האמת**          │  ‏האיחוד של השניים.
                   │ getDB().getAllMessages()    │  ‏אין דרך אחרת ‏להשיג ‏את ‏זדרמה.
                   └──────────────┬──────────────┘
                                  ▼
                   ┌──────────────────────────────────────────┐
                   │ filterMessages()  ← pure/messageFilters  │
                   │  dest/sender: phoneMatches (‏דו-כיווני)   │
                   │  since:       parseServerDate (Asia/Jer) │  ← ‏עובדה 8
                   │  ‏מיון DESC ‏ואז slice(0, limit)            │
                   └──────────────┬───────────────────────────┘
                                  ▼
        { messages, count, total, synced, fetchedAt, errors }
```

---

## §4 — Commits ‏בסדר

> ‏אחרי כל commit — ‏הרץ את ה-Verification ‏שלו ו**‏הדבק את הפלט** ‏ב-`docs/walkthrough.md`.
> ‏טענת-סטטוס בלי הפקודה שהפיקה אותה ‏אינה נחשבת.
> **‏השער נשאר FAIL ‏עד Commit 3.** ‏זה תקין ‏ומתוכנן.

### Commit 1 — ‏עזרות טהורות (approach: **tdd**)

‏חמישה מודולים טהורים ‏+ ‏שתי עזרות שרת. ‏אין כאן ראוט ‏ואין התנהגות חדשה ‏באפליקציה.

**‏קבצים חדשים**:

| ‏קובץ | ‏מקור | ‏הערה |
|---|---|---|
| `src/lib/pure/phone.ts` | **‏גזור כלשונו** ‏מ-`slice/inboxsms-m2m-api` | 65 ‏שורות; ‏אל תשנה סמנטיקה |
| `src/lib/pure/phone.test.ts` | ‏גזור כלשונו ‏מאותו ענף | 98 ‏שורות |
| `src/lib/pure/datetime.ts` | ‏גזור כלשונו ‏מאותו ענף | `parseServerDate`/`DEFAULT_TIMEZONE` |
| `src/lib/pure/datetime.test.ts` | ‏גזור כלשונו ‏מאותו ענף | ‏מאשר UTC ‏מדויק ⇒ ‏נופל תחת `TZ=UTC` ‏אם הפרסינג נאיבי |
| `src/lib/pure/apiKey.ts` | **‏חדש** | ‏החלטת-האימות, ‏בלי `$env` ‏ובלי SvelteKit |
| `src/lib/pure/apiKey.test.ts` | **‏חדש** | ‏כולל ‏את מסלול ה-503 |
| `src/lib/pure/throttle.ts` | **‏חדש** — ‏לב הסלייס | ‏ראה §9 ‏ש"פ 1 |
| `src/lib/pure/throttle.test.ts` | **‏חדש** | |
| `src/lib/server/apiKeyAuth.ts` | ‏גזור ‏**‏והתאם** | ‏עוטף את `checkApiKey` |
| `src/lib/server/queryParams.ts` | **‏גזור כלשונו** | `nonNegativeIntParam` |

**‏קובץ שמשתנה**: `src/lib/utils/phone.ts` — 🔴 **‏הערה ‏בלבד. ‏הגוף ‏לא ‏משתנה.**
(r1 ‏הציע ‏להפוך ‏אותו ‏ל-delegate; ‏אביגיל ‏מדדה ‏שזה ‏שובר ‏תצוגה — §9 ‏ש"פ 2.)

```ts
/**
 * ‏נרמול מספר טלפון ישראלי **‏לתצוגה**: +972/972 → 0.
 *
 * 🔴 **‏אסור ‏להשוות ‏דרכה ‏קלט ‏חיצוני ‏מול ‏ערך ‏מאוחסן.** ‏היא ‏חד-כיוונית
 * (`972…`→`0…`), ‏ולכן `dest=0559661922` ‏לעולם ‏לא ‏"‏ימצא"‏ ‏דרכה ‏את `972559661922`.
 * ‏להשוואה ‏כזאת: `phoneMatches` ‏מ-`$lib/pure/phone.ts`, ‏שמנרמל ‏את ‏**‏שני** ‏הצדדים.
 * ‏זה ‏הבאג ‏שכבר ‏חזר ‏פעמיים.
 *
 * ‏מה ‏שכן ‏מותר, ‏ונעשה ‏היום: ‏השוואה ‏**‏סימטרית** ‏שבה ‏שני ‏הצדדים ‏עוברים ‏את ‏הפונקציה
 * ‏הזאת — `groupMessagesByPhone` (`sms-service.ts:73,78` ‏מול `:98`). ‏זה ‏תקין ‏**‏כל ‏עוד
 * ‏לא ‏מחליפים ‏צד ‏אחד ‏בלבד**; ‏ראה ‏את ‏הערת-הזוגיות ‏שם.
 *
 * ‏היא ‏גם ‏**‏משמרת ‏במכוון** ‏קלט ‏שאינו ‏מספר ‏ישראלי: `'Bit4U'` ‏נשאר `'Bit4U'`,
 * ‏ומספר ‏זר `'12125551234'` ‏נשאר ‏כפי ‏שהוא — `Message.svelte:33` ‏מציג ‏אותם ‏למשתמשת.
 */
export function formatPhone(phone: string): string {
    return phone.replace(/^\+?972/, '0');
}
```

> ‏שורת ה-`return` ‏**‏מועתקת ‏בית-בית ‏מהבסיס** — ‏אל ‏תוסיף ‏לה ‏הערה ‏נגררת ‏ואל ‏תעצב ‏אותה
> ‏מחדש. DoD 17(‏ב) ‏דורש ‏שה-diff ‏של ‏הקובץ ‏יכיל ‏**‏רק** ‏שורות ‏הערה.

**‏קובץ חדש**: `src/lib/utils/phone.test.ts` — **‏טסט-פינים** ‏שמקבע ‏את ‏ההתנהגות ‏הקיימת,
‏כדי ‏ש"‏ניקוי"‏ ‏עתידי ‏לא ‏יחליף ‏אותה ‏ב-`toLocalPhone` ‏ויישבר ‏בשקט:

| ‏קלט | ‏פלט ‏נדרש | ‏למה |
|---|---|---|
| `'972559661922'` · `'+972559661922'` | `'0559661922'` | ‏המקרה ‏שבשבילו ‏היא ‏קיימת |
| `'0559661922'` | `'0559661922'` | ‏אידמפוטנטי |
| `'Bit4U'` · `'WhatsApp'` | ‏זהה ‏לקלט | 🔴 sender-ID ‏אלפאנומרי — ‏המדידה ‏של אביגיל |
| `'12125551234'` | ‏זהה ‏לקלט | ‏מספר ‏זר ‏אינו ‏מקבל ‏אפס ‏מוביל |

**`src/lib/pure/apiKey.ts`** (‏חדש):

```ts
/** ‏החלטת האימות למכונה-מול-מכונה. ‏מודול טהור — ‏אין `$env` ‏ואין `@sveltejs/kit`. */
export type ApiKeyVerdict = 'ok' | 'unconfigured' | 'unauthorized';

/**
 * `configured` — ‏הערך מהשרת (`API_KEY`). ‏ריק/‏חסר ⇒ `unconfigured` ⇒ **503**,
 * ‏ולא מעבר שקט: ‏שרת בלי מפתח אינו שרת פתוח (‏פקודת-המשימה §3.2).
 */
export function checkApiKey(
    configured: string | undefined,
    authorizationHeader: string | null,
    apiKeyHeader: string | null
): ApiKeyVerdict {
    const expected = configured?.trim();
    if (!expected) return 'unconfigured';

    const bearer = authorizationHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
    const provided = bearer || apiKeyHeader?.trim();
    return provided && provided === expected ? 'ok' : 'unauthorized';
}
```

**`src/lib/server/apiKeyAuth.ts`**:

```ts
import { env } from '$env/dynamic/private';
import { error } from '@sveltejs/kit';
import { checkApiKey } from '$lib/pure/apiKey.ts';

/** ‏אימות מכונה-מול-מכונה ל-`/api/*` (Bearer ‏או `X-API-Key`). */
export function assertApiKey(request: Request): void {
    const verdict = checkApiKey(
        env.API_KEY,
        request.headers.get('authorization'),
        request.headers.get('x-api-key')
    );
    if (verdict === 'unconfigured') error(503, 'API_KEY is not configured on the server');
    if (verdict === 'unauthorized') error(401, 'Unauthorized');
}
```

**`src/lib/pure/throttle.ts`** (‏חדש — ‏קרא את §9 ‏ש"פ 1 ‏לפני שאתה כותב אותו):

```ts
/**
 * ‏החלטת החנק. ‏מודול טהור — ‏בלי KV, ‏בלי `$env`, ‏בלי SvelteKit.
 *
 * 🔴 ‏למה השוואת-חותמות ‏ולא TTL ‏כמנגנון:
 * Cloudflare KV **‏דוחה `expirationTtl < 60`** (‏נמדד — §0.5 ‏עובדה 2, ‏גם מקומית
 * ‏מול miniflare). ‏חנק של 5 ‏שניות ‏דרך TTL ‏פשוט ‏אינו קיים. ‏ה-TTL ‏כאן משמש ‏רק
 * ‏לניקוי המפתח, ‏וההחלטה עצמה היא השוואה בין החותמת השמורה לבין ‏עכשיו.
 */
export const KV_MIN_TTL_SEC = 60;
export const DEFAULT_THROTTLE_SEC = 5;

/** ‏קלט לא-תקין ‏נופל לברירת המחדל ‏ולא מבטל את החנק ‏בשקט. */
export function parseThrottleSec(raw: string | undefined): number {
    if (raw === undefined || raw.trim() === '') return DEFAULT_THROTTLE_SEC;
    const n = Number(raw);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) return DEFAULT_THROTTLE_SEC;
    return n;
}

export function keyTtlSec(throttleSec: number): number {
    return Math.max(throttleSec, KV_MIN_TTL_SEC);
}

/** `lastIso` — ‏הערך ששמור ב-KV, ‏או `null`. ‏ספק: ‏אל תחנוק. */
export function isThrottled(lastIso: string | null, nowMs: number, throttleSec: number): boolean {
    if (throttleSec <= 0 || !lastIso) return false;
    const last = Date.parse(lastIso);
    if (!Number.isFinite(last)) return false;   // ‏ערך פגום ⇒ ‏מושכים
    if (last > nowMs) return false;             // ‏חותמת עתידית ⇒ ‏לא ‏חונקים ‏לנצח
    return nowMs - last < throttleSec * 1000;
}
```

**‏טסטים ‏שחייבים להיכתב ‏לפני ‏המימוש** (TDD — `throttle.test.ts`, `apiKey.test.ts`):

| # | ‏מקרה | ‏ציפייה |
|---|---|---|
| 1 | `isThrottled(null, t, 5)` | `false` — ‏אין חותמת ⇒ ‏מושכים |
| 2 | `isThrottled(iso(t-1000), t, 5)` | `true` |
| 3 | `isThrottled(iso(t-5000), t, 5)` | `false` — ‏הגבול ‏בדיוק ‏פתוח |
| 4 | `isThrottled(iso(t-4999), t, 5)` | `true` |
| 5 | `isThrottled(iso(t-1000), t, 0)` | `false` — `0` ‏מכבה את החנק |
| 6 | `isThrottled('not-a-date', t, 5)` | `false` |
| 7 | `isThrottled(iso(t+60000), t, 5)` | `false` — ‏חותמת עתידית |
| 8 | `parseThrottleSec` ‏על `undefined`/`''`/`'abc'`/`'-1'`/`'2.5'` | `5` ‏בכולם |
| 9 | `parseThrottleSec('0')`/`('30')` | `0` / `30` |
| 10 | `keyTtlSec(5)` / `keyTtlSec(90)` | `60` / `90` — ‏רצפת ה-60 |
| 11 | `checkApiKey(undefined, …)` ‏ו-`checkApiKey('   ', …)` | `'unconfigured'` |
| 12 | `checkApiKey('k', 'Bearer k', null)` · `(…, null, 'k')` · `'bearer k'` | `'ok'` ×3 |
| 13 | `checkApiKey('k', null, null)` · `('k','Bearer x',null)` · `('k',null,'')` | `'unauthorized'` ×3 |
| 14 | `checkApiKey('k', 'Bearer  k  ', null)` | `'ok'` — ‏רווחים נחתכים |

**Verification**:

```bash
npm run test:unit                 # ‏חייב לכלול את הטסטים החדשים; ‏אפס נפילות
TZ=UTC npm run test:unit          # 🔴 ‏חייב לעבור גם כאן — ‏זה מה שתופס פרסינג נאיבי
npm run check                     # 0 errors and 0 warnings
```

> ⚠️ ‏יבוא ‏בין מודולי `pure` ‏חייב **‏סיומת `.ts`** (`from './phone.ts'`) — ‏בלעדיה
> `node --test` ‏נופל ב-`ERR_MODULE_NOT_FOUND`. `allowImportingTsExtensions` ‏כבר ב-`tsconfig`.
> ⚠️ `pure/*` **‏לא מייבא `$lib`, ‏לא `$env`, ‏ולא `node:*` ‏מלבד `node:crypto`** — ‏אחרת
> ‏הוא מפסיק לרוץ ב-`node --test`. ‏יבוא-טיפוס ‏מ-`../types.ts` ‏מותר (‏נמחק בקומפילציה).

---

### Commit 2 — ‏חנק הסנכרון מעל KV (approach: **integration**)

**`src/lib/server/sms-service.ts`** — ‏חילוץ ‏בלבד. ‏ההתנהגות של `refreshMessages()`
‏**‏חייבת להישאר זהה** (‏אותו סדר, ‏אותם לוגים):

```ts
export interface ProviderError { provider: string; message: string }

/** ‏משיכה מכל הספקים ‏ושמירה ל-D1. ‏שגיאת ספק ‏אינה מפילה את השאר — ‏היא מוחזרת. */
export async function pullProviders(): Promise<ProviderError[]> {
    const db = getDB();
    const errors: ProviderError[] = [];
    for (const provider of getProviders()) {
        try {
            const messages = await provider.fetchMessages();
            if (messages.length > 0) {
                const inserted = await db.insertMessages(messages, provider.name);
                apiLogger.debug({ provider: provider.name, fetched: messages.length, inserted }, 'סנכרון הודעות');
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'unknown';
            apiLogger.error({ provider: provider.name, error: message }, 'שגיאה בשליפת הודעות מפרוביידר');
            errors.push({ provider: provider.name, message });
        }
    }
    return errors;
}

export async function refreshMessages(): Promise<Message[]> {
    await pullProviders();
    const allMessages = await getDB().getAllMessages();
    apiLogger.debug({ count: allMessages.length }, 'התקבלו הודעות מ-D1');
    return allMessages;
}
```

**‏תוספת ‏שנייה ‏ויחידה ‏בקובץ ‏הזה — ‏הערה ‏מעל `groupMessagesByPhone`** (‏אביגיל r2 ‏ממצא 5).
‏אל ‏תשנה ‏את ‏גוף ‏הפונקציה:

```ts
/**
 * ‏קיבוץ ‏לפי ‏יעד. **‏אינווריאנט ‏זוגיות**: ‏מפתחות ‏הדליים (‏שורות 73, 78) ‏וההשמה ‏אליהם
 * (‏שורה 98) ‏חייבים ‏לעבור ‏את ‏**‏אותו** ‏מנרמל — `formatPhone`. ‏החלפה ‏של ‏צד ‏אחד ‏בלבד
 * ‏ב-`toLocalPhone`/`nationalNumber` ‏תשבור ‏את ‏הקיבוץ ‏**‏בשקט**: ‏הודעות ‏ייפלו ‏לדלי ‏חדש
 * ‏במקום ‏לדלי ‏של ‏המספר. ‏להשוואת ‏קלט-חיצוני-מול-מאוחסן ‏יש `phoneMatches` — ‏לא ‏כאן.
 */
```

**`src/lib/server/sync.ts`** (‏חדש):

```ts
import { env } from '$env/dynamic/private';
import { getKV } from './kv';
import { pullProviders, type ProviderError } from './sms-service';
import { apiLogger } from './logger';
import { isThrottled, keyTtlSec, parseThrottleSec } from '$lib/pure/throttle.ts';

/** ‏מפתח יחיד ‏לכל התהליך. ‏אין מפתח-לכל-ספק — ‏החנק הוא על ה*‏סבב*, ‏לא על הספק. */
export const SYNC_KEY = 'sync:last';

export interface SyncResult {
    /** ‏האם ‏הקריאה הזאת ‏באמת ‏משכה מהספקים. */
    synced: boolean;
    /** ISO ‏של המשיכה ‏האחרונה — ‏הנוכחית ‏אם `synced`, ‏אחרת ‏הקודמת. */
    fetchedAt: string;
    errors: ProviderError[];
}

export async function syncThrottled(now: number = Date.now()): Promise<SyncResult> {
    const throttleSec = parseThrottleSec(env.REFRESH_THROTTLE_SEC);
    const kv = getKV();

    let last: string | null = null;
    try {
        last = await kv.get(SYNC_KEY);
    } catch (error) {
        // ‏קריאת KV ‏שנכשלה ‏אינה מצדיקה 500 ‏לסוכן — ‏היא ‏רק ‏מבטלת את החנק לסבב הזה.
        apiLogger.warn({ error: error instanceof Error ? error.message : 'unknown' }, 'חנק: קריאת KV נכשלה');
    }

    if (isThrottled(last, now, throttleSec)) {
        return { synced: false, fetchedAt: last as string, errors: [] };
    }

    const errors = await pullProviders();
    const iso = new Date(now).toISOString();
    try {
        await kv.set(SYNC_KEY, iso, keyTtlSec(throttleSec));
    } catch (error) {
        apiLogger.error({ error: error instanceof Error ? error.message : 'unknown' }, 'חנק: כתיבת חותמת נכשלה');
    }
    return { synced: true, fetchedAt: iso, errors };
}
```

> 🔴 `keyTtlSec` ‏ולא `throttleSec` ‏ב-`kv.set`. ‏מי שיעביר 5 ‏יקבל
> `KV PUT failed: 400 Invalid expiration_ttl of 5` (‏עובדה 2) — ‏והמפתח **‏לא ייכתב**,
> ‏כלומר ‏החנק ‏פשוט ‏לא יעבוד. ‏זו הנפילה ‏הכי סבירה בסלייס הזה.

**Verification** (‏השער עדיין FAIL — ‏אין ראוטים):

```bash
npm run check && npm run test:unit && TZ=UTC npm run test:unit
grep -n "keyTtlSec" src/lib/server/sync.ts        # ‏חייב להופיע ב-kv.set
grep -rn "refreshMessages" src/                    # ‏הקוראים ‏לא השתנו: +page.server.ts, sms-service
```

---

### Commit 3 — ‏שני הראוטים (approach: **integration**) — ‏כאן השער נהיה ירוק

**`src/lib/pure/messageFilters.ts`** (‏חדש — **‏אל תעתיק מהענף האחר**, ‏מודל שונה):

```ts
import type { StoredMessage } from '../types.ts';
import { nationalNumber, phoneMatches } from './phone.ts';
import { DEFAULT_TIMEZONE, parseServerDate } from './datetime.ts';

export interface MessageFilter {
    /** ‏מספר היעד. ‏כל פורמט — ‏ההשוואה דו-כיוונית. */
    dest?: string | null;
    /** ‏מספר השולח. ‏כל פורמט. **‏לא** ‏חיפוש טקסט — ‏מחוץ ל-scope. */
    sender?: string | null;
    /** ‏חלון ‏בשניות ‏אחורה ‏מ-`now`. */
    sinceSeconds?: number;
    limit?: number;
    now?: number;
    timeZone?: string;
}

export function filterMessages(rows: StoredMessage[], opts: MessageFilter): StoredMessage[] {
    const tz = opts.timeZone ?? DEFAULT_TIMEZONE;
    let out = rows;

    // ‏מספר בלי ספרות ‏הוא בקשה שגויה — **‏נכשלים סגור**, ‏לא מחזירים את הכול.
    if (opts.dest != null && opts.dest !== '') {
        out = nationalNumber(opts.dest) ? out.filter((m) => phoneMatches(m.destination, opts.dest)) : [];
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

    // ‏מיון ‏ב-JS ‏ולא ב-SQL: ב-D1 ‏מעורבים ‏שני פורמטים (ISO ‏מזדרמה, ‏ערום ‏מימות —
    // ‏עובדה 7), ‏ו-`ORDER BY receive_date DESC` ‏משווה ‏אותם ‏לקסיקוגרפית.
    out = [...out].sort((a, b) => parseServerDate(b.receive_date, tz) - parseServerDate(a.receive_date, tz));

    if (opts.limit != null) out = out.slice(0, opts.limit);
    return out;
}
```

**‏טסטים ‏ל-`messageFilters`** (‏לפחות): `dest` ‏מקומי ‏מוצא בינלאומי ‏ולהפך · `dest=abc` → `[]` ·
`sender` ‏אותו דבר · `since` ‏עם ‏חותמת **‏ערומה** ‏ועם ISO ‏באותו מערך · `limit=0` → `[]` ·
`limit` ‏חותך ‏אחרי ‏המיון (‏כלומר ‏מחזיר את ‏החדשות) · ‏שורה עם `receive_date` ‏פגום ‏אינה מפילה.

**`src/routes/api/messages/+server.ts`** (‏חדש):

```ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { nonNegativeIntParam } from '$lib/server/queryParams';
import { syncThrottled } from '$lib/server/sync';
import { getDB } from '$lib/server/db';
import { filterMessages } from '$lib/pure/messageFilters.ts';

const DEFAULT_LIMIT = 100;

export const GET: RequestHandler = async ({ request, url }) => {
    assertApiKey(request);

    // ‏אימות פרמטרים **‏לפני** ‏המשיכה: ‏בקשה שגויה ‏לא תשלם ‏בקריאה לספק.
    const sinceSeconds = nonNegativeIntParam(url.searchParams.get('since'), 'since', undefined);
    const limit = nonNegativeIntParam(url.searchParams.get('limit'), 'limit', DEFAULT_LIMIT);

    const { synced, fetchedAt, errors } = await syncThrottled();

    // D1 ‏הוא מקור האמת — ‏הודעות זדרמה ‏קיימות ‏רק ‏כאן (‏פקודת-המשימה §3.3).
    const rows = await getDB().getAllMessages();
    const messages = filterMessages(rows, {
        dest: url.searchParams.get('dest'),
        sender: url.searchParams.get('sender'),
        sinceSeconds,
        limit
    });

    return json({ messages, count: messages.length, total: rows.length, synced, fetchedAt, errors });
};
```

**`src/routes/api/numbers/+server.ts`** (‏חדש):

```ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { assertApiKey } from '$lib/server/apiKeyAuth';
import { getAvailablePhoneNumbers } from '$lib/server/sms-service';

export const GET: RequestHandler = async ({ request }) => {
    assertApiKey(request);
    return json({ numbers: await getAvailablePhoneNumbers() });
};
```

> `/api/numbers` **‏אינו מסנכרן ‏ואינו נחנק** — ‏הוא שואל את זדרמה ‏על מספרים, ‏לא על הודעות.
> ‏אם זדרמה נכשלת, `fetchDirectNumbers()` ‏מחזירה `[]` ‏בשקט (`zadarma.ts:52-55`) ⇒
> ‏שורת-השער "‏שני מספרים"‏ ‏תיפול. ‏זו **‏נפילת סביבה** — ‏בדוק ‏עם ‏הבדיקה ‏שב-§6 ‏סיכון 4
> ‏לפני ‏שאתה מחפש באג בקוד שלך.

**Verification**:

```bash
# ‏שרת פיתוח ב-worktree, ‏ואז:
GATE_PORT=5273 ./dev/gate-m2m-api.sh          # ‏דרוש: GATE: PASS, exit 0, ‏כל 30 ‏השורות
GATE_PORT=5273 ./dev/gate-webhook.sh          # ‏רגרסיה: ‏חייב להישאר GATE: PASS
npm run check && npm run test:unit && TZ=UTC npm run test:unit
```

---

### Commit 4 — ‏תיעוד (approach: **none**)

- **`.env.example`** — ‏שתי שורות חדשות ‏עם ‏ערכי-דמה ‏בלבד:
  ```
  # מפתח למכונה-מול-מכונה (Bearer / X-API-Key) — בלעדיו כל /api/* מחזיר 503
  API_KEY=<...>
  # חנק המשיכה מהספקים, בשניות. ברירת מחדל 5. 0 = בלי חנק
  REFRESH_THROTTLE_SEC=5
  ```
  🔴 **‏ערכי דמה. ‏אסור להעתיק מ-`.env`.**
- **`README.md`** — ‏סעיף `## API לסוכנים (M2M)` ‏אחרי `## מיגרציות D1`:
  ‏שני האנדפוינטים, ‏שתי צורות האימות, ‏טבלת הפרמטרים (`dest`/`sender`/`since`/`limit`),
  ‏כולל ‏המקרים ‏הקצה ‏שהוכרעו: `limit=0` ‏הוא ‏אפס ‏ולא ‏"‏בלי ‏הגבלה"‏, `since=0` ‏מחזיר ‏ריק
  ("0 ‏שניות ‏אחורה"‏), ‏ומספר ‏בלי ‏ספרות ‏ב-`dest`/`sender` ‏**‏נכשל ‏סגור** ‏ומחזיר ‏ריק,
  ‏מבנה התשובה, ‏ו**‏משמעות `synced`/`fetchedAt`** ‏לסוכן ‏שממתין לקוד.
  ‏כלול ‏את הרצפה: ‏החנק ‏עובד ‏בדיוק-שניות ‏מקומית, ‏ובייצור ‏הוא ‏best-effort ‏בגלל
  ‏העקביות-בסופו-של-דבר של KV (§5ב).
- **`docs/walkthrough.md`** — ‏פלטי ה-Verification ‏של כל commit, ‏כולל ‏פלט השער ‏המלא.

**Verification**: `npm run check` · `git diff` ‏נקי מסודות.

---

## §5 — DoD ‏בר-אימות

| # | ‏בדיקה | ‏איך | ‏קריטריון |
|---|---|---|---|
| 1 | ‏השער ירוק | `GATE_PORT=5273 ./dev/gate-m2m-api.sh` | `GATE: PASS`, exit 0, **‏כל 30 ‏השורות** |
| 2 | ‏השער ‏ירוק ‏גם בהרצה **‏שנייה ‏רצופה** | ‏אותה פקודה ‏מיד שוב | `GATE: PASS` — ‏מוכיח ‏שההכנה ‏והנונס ‏עובדים |
| 3 | **`API_KEY` ‏חסר ⇒ 503** | ‏שרת-משנה: `API_KEY= NODE_OPTIONS=… npx vite dev --port 5274 --strictPort` ‏ואז `curl -s -o /dev/null -w '%{http_code}' localhost:5274/api/messages` | `503` (‏ולא 401 ‏ולא 200). ‏הרוג ‏את ה-PID ‏שהשקת |
| 4 | **‏ה-knob ‏נאכף** | ‏שלושה ‏צעדים, ‏בסדר ‏הזה: **(‏א)** ‏כבה ‏את ‏שרת 5273 (‏מתכון §0 — ‏אותו worktree ⇒ ‏אותו `.wrangler/state`) · **(‏ב)** 🔴 **‏מחק ‏את ‏החותמת**: `npx wrangler kv key delete --local --binding SMS_INBOX 'sync:last'` — ‏היא ‏שורדת ‏על ‏**‏הדיסק** 60 ‏שנ' ‏גם ‏אחרי ‏שהשרת ‏מת, ‏ומול ‏חנק ‏של 30 ‏הקריאה ‏הראשונה ‏הייתה ‏נחנקת ‏בלי ‏שום ‏באג (‏אביגיל r2 ‏ממצא 2) · **(‏ג)** ‏שרת ‏יחיד `REFRESH_THROTTLE_SEC=30 … --port 5274`; ‏קריאה, ‏ואז ‏קריאה ‏אחרי 8 ‏שניות | ‏הראשונה `synced=true`, ‏השנייה `synced=false` — ‏כלומר 30 ‏נאכף ‏ולא 5 ‏מקודד. (‏פקודת ‏המחיקה ‏נמדדה: ‏אחריה `kv key get` ‏מחזיר `Value not found`) |
| 5 | typecheck | `npm run check` | `0 errors and 0 warnings` |
| 6 | ‏יוניט — **‏בשני אזורי זמן** | `npm run test:unit` ‏וגם `TZ=UTC npm run test:unit` | ‏שניהם ‏אפס נפילות. **‏הרץ ‏תחת Node 22** — ‏מחרוזות ‏ה-TAP ‏בבריף (`# pass`, `# fail`, `not ok`) ‏הן ‏פלט ‏של 22; ‏ב-25 (‏ברירת ‏המחדל ‏במכונה) ‏אותו ‏מצב ‏מודפס ‏כ-`ℹ pass` / `ℹ fail` / `✖`. ‏שתי ‏הגרסאות ‏מריצות ‏את ‏הטסטים — ‏רק ‏הפורמט ‏שונה |
| 7 | build | `fnm use 22 && npm run build` | exit 0 |
| 8 | **‏רגרסיה: ‏שער הסלייס הקודם** | `GATE_PORT=5273 ./dev/gate-webhook.sh` | `GATE: PASS` |
| 9 | **‏רגרסיה: ‏מסלול ה-UI ‏עדיין עובד** | 🔴 **‏אל ‏תריץ `npx playwright test`** — `playwright.config.ts` ‏נעול ‏על `baseURL: localhost:5173` ‏עם `reuseExistingServer`, ‏כלומר ‏הוא ‏ימדוד ‏את ‏**‏השרת ‏של ‏המשתמשת** ‏ואת ‏הקוד ‏שלה, ‏והספק ‏היחיד ‏פונה ‏ל-`/messages` ‏שאינו ‏נתיב ‏בריפו (‏אביגיל r2 ‏ממצא 3). ‏במקומו — ‏המתכון ‏שמרדכי ‏הריצה ‏על ‏ה-base, ‏מול ‏**‏הפורט ‏שלך**: ‏ראה ‏את ‏הבלוק ‏מתחת ‏לטבלה | `HTTP 200` · ‏הגוף ‏מכיל ‏את ‏**‏שני** ‏המספרים ‏ואת `grouped` ‏ו-`authenticated`. ‏הדבק ‏את ‏הפלט |
| 10 | **‏מוטציה M1 — ‏ביטול החנק** | ‏החלף ‏את גוף `isThrottled` ‏ב-`return false`, ‏שער, ‏החזר | ‏נופלות **‏בדיוק ‏שתיים**: "‏קריאה מיָדית נחנקת"‏ ‏ו-"`fetchedAt` ‏קפוא"‏. ‏שינוי בשורה אחרת = ‏רגרסיה. 🔴 **‏סטייה ‏מוצהרת ‏מפקודת-המשימה §8ב**, ‏שנעלה ‏"**‏רק** ‏שורת ‏'‏נחנקת'‏"‏: ‏השער ‏שלנו ‏הוסיף ‏שורה ‏שנייה (`fetchedAt` ‏קפוא) ‏שמודדת ‏את ‏**‏אותה** ‏תכונה ‏מזווית ‏שנייה, ‏ולכן ‏היא ‏חייבת ‏ליפול ‏איתה. ‏אימות: ‏אביגיל r2, ‏שורה-שורה. ‏זו ‏הרחבה, ‏לא ‏ריכוך |
| 11 | **‏מוטציה M2 — ‏ביטול נרמול ה-`dest`** | ‏ב-`filterMessages` ‏החלף `phoneMatches(m.destination, opts.dest)` ‏ב-`m.destination === opts.dest`, ‏שער, ‏החזר | **‏נופלת ‏שורה ‏אחת ‏בדיוק**: "`dest` ‏מקומי מוצא בינלאומי"‏. ‏כל ‏29 ‏האחרות ‏נשארות ‏ירוקות — ‏כולל 3 ‏שורות ‏`dest` ‏האחרות ‏ו-3 ‏שורות ‏`since` (‏אינן ‏שולחות `dest` ‏כלל). ‏שורה ‏נוספת ‏שנופלת = **‏רגרסיה, ‏עצור** |
| 12 | **‏מוטציה M3 — ‏פרסינג נאיבי של תאריך** | ‏ב-`parseServerDate` ‏החזר `new Date(raw).getTime()` ‏תמיד, ‏ואז ‏שתי ריצות היוניט | **‏נמדד ע"י אביגיל, ‏זה ‏מה ‏שדרוש**: `npm run test:unit` → **`# fail 1`** (`not ok 4 - אזור זמן חלופי` — ‏הטסט ‏מעביר `'UTC'` ‏מפורשות ‏והמוטציה ‏מתעלמת ‏מהפרמטר) · `TZ=UTC npm run test:unit` → **`# fail 3`**. ‏המספר ‏שעולה ‏מ-1 ‏ל-3 ‏הוא ‏ההוכחה ‏שהתלות-ב-TZ ‏מכוסה. (‏המחרוזות ‏הן ‏פלט **Node 22**; ‏ב-25 ‏זה `ℹ fail 1` / `ℹ fail 3` ‏ו-`✖ אזור זמן חלופי`.) ‏החזר |
| 13 | **‏מוטציה M4 — ‏רצפת ה-TTL** | ‏ב-`sync.ts` ‏העבר `throttleSec` ‏במקום `keyTtlSec(throttleSec)`, ‏הרץ ‏שער | ‏נופלות שורות החנק ‏(‏המפתח ‏לא נכתב). ‏הדבק ‏גם ‏את שגיאת ה-KV ‏מהלוג. ‏החזר |
| 14 | ‏אין `--remote` ‏חדש | `if git diff integration/run-m2m-api-on-d1...HEAD -- . ':(exclude)README.md' ':(exclude)docs/' \| grep -q -- '--remote'; then echo FAIL; else echo OK; fi` | `OK` (‏אל תשתמש ב-`grep -c` ‏בשרשרת `&&`) |
| 15 | ‏אין דליפת סוד | `git diff integration/run-m2m-api-on-d1...HEAD` | ‏אין ערך מ-`.env`; `.env.example` ‏עם דמה בלבד; ‏אין מפתח בלוגים |
| 16 | ‏ממשק `KVStore` ‏לא נגע | `git diff integration/run-m2m-api-on-d1...HEAD -- src/lib/server/kv/types.ts` | **‏ריק** |
| 17 | ‏מסלול ה-UI ‏לא נגע | (‏א) `git diff … -- src/routes/+page.server.ts src/lib/components/` · (‏ב) `git diff … -- src/lib/utils/phone.ts` | (‏א) **‏ריק** · (‏ב) **‏רק ‏שורות ‏הערה** — ‏גוף ‏הפונקציה ‏זהה ‏בית-בית (§9 ‏ש"פ 2) |
| 18 | ‏אין ראוטים מועתקים | (‏א) `grep -rn "EnrichedMessage\|accountId\|listAvailableNumbers" src/` · (‏ב) `grep -rn "server_date" src/routes/` | ‏שניהם ‏ריקים. **‏אל ‏תריץ ‏את (‏ב) ‏על ‏כל `src/`** — `datetime.ts` ‏נגזר ‏כלשונו ‏ומזכיר `server_date` ‏בהערות (‏שורות 6, 11, 42); ‏זה ‏תקין ‏ואין ‏לערוך ‏אותו |
| 19 | ‏שדה `errors` ‏קיים ‏ושמיש | 🔴 `$API_KEY` **‏אינו ‏בסביבת ‏ה-shell** — ‏הוא ‏רק ‏ב-`.env` (‏אביגיל r2 ‏ממצא 4; ‏בלי ‏זה ‏מקבלים 401 ‏ו-`KeyError` ‏ומסיקים ‏באג ‏שאינו ‏קיים). ‏טען ‏קודם:<br>`set -a; . ./.env; set +a`<br>`curl -s -w '\nHTTP %{http_code}\n' -H "Authorization: Bearer $API_KEY" 'http://localhost:5273/api/messages?limit=1' \| python3 -c 'import sys,json;t=sys.stdin.read();b=t.rsplit("HTTP",1);d=json.loads(b[0]);print("HTTP"+b[1].strip(), "| keys:", sorted(d), "| errors:", d.get("errors"))'` | `HTTP 200` · `errors` ‏קיים ‏ברשימת ‏המפתחות ‏והוא **‏רשימה ‏ריקה** ‏מקומית. ‏אם ‏אינו ‏ריק — ‏הדבק ‏אותו: ‏זו ‏נפילת-ספק, ‏לא ‏באג ‏בקוד ‏שלך |

### ‏המתכון ‏של DoD 9 — ‏רגרסיית ‏מסלול ה-UI ‏בלי Playwright

‏הורץ ‏ע"י ‏מרדכי ‏על ‏ה-base (`93bc9fa`, ‏שרת ‏על 5273). ‏האישורים ‏נקראים ‏**‏בתוך** ‏התהליך
‏מ-`.env` ‏ולא ‏עוברים ‏ב-argv (‏שם `ps` ‏של ‏סוכן ‏אחר ‏היה ‏רואה ‏אותם):

```bash
cat > /tmp/ui-regression.mjs <<'EOF'
import { readFileSync } from 'node:fs';
const e = Object.fromEntries(readFileSync('.env','utf8').split('\n')
  .filter(l => l.includes('=') && !l.trim().startsWith('#'))
  .map(l => { const i = l.indexOf('='); return [l.slice(0,i).trim(), l.slice(i+1).trim().replace(/^['"]|['"]$/g,'')]; }));
const body = new URLSearchParams({ username: e.CLIENT_USERNAME, password: e.CLIENT_PASSWORD });
const port = process.env.UI_PORT || 5273;
const r = await fetch(`http://localhost:${port}/?/login`, {
  method: 'POST',
  headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
  body
});
const t = await r.text();
console.log('HTTP', r.status, '| len', t.length);
for (const n of ['0515131038','0559661922']) console.log(`מכיל ${n}:`, t.includes(n));
console.log('מכיל "grouped":', t.includes('grouped'), '| מכיל "authenticated":', t.includes('authenticated'));
EOF
UI_PORT=5273 node /tmp/ui-regression.mjs
```

**‏הפלט ‏על ‏ה-base** (‏זה ‏מה ‏שחייב ‏לחזור ‏גם ‏אחרי ‏הסלייס):

```
HTTP 200 | len 11667
מכיל 0515131038: true
מכיל 0559661922: true
מכיל "grouped": true | מכיל "authenticated": true
```

> ‏למה ‏זה ‏מספיק: ‏המסלול ‏שנבדק ‏הוא ‏בדיוק ‏זה ‏שהסלייס ‏נוגע ‏בשוליו — `authenticateClient`
> → `refreshMessages()` (‏שעבר ‏חילוץ ‏ב-Commit 2) → `getAvailablePhoneNumbers()` →
> `groupMessagesByPhone()`. ‏אם ‏החילוץ ‏שינה ‏התנהגות, ‏או ‏אם ‏הקיבוץ ‏נשבר, ‏אחד ‏משלושת
> ‏ה-`true` ‏יהפוך ‏ל-`false`. ‏`len` ‏משתנה ‏עם ‏מספר ‏ההודעות — ‏אל ‏תדרוש ‏11667 ‏בדיוק.
> ‏🔴 ‏מדוד ‏**‏את ‏הפורט ‏שלך**. ‏אם ‏תריץ ‏בלי `UI_PORT` ‏מול 5173 — ‏מדדת ‏את ‏השרת ‏של ‏המשתמשת.


---

## §5ב — ‏מה ה-DoD ‏הזה **‏אינו** ‏טוען 🔴

> ‏מפקודת-המשימה §8ד. **‏אליעזר וכלב: ‏אסור לנסח מסקנה שסותרת את הסעיף הזה.**

- ❌ **‏לא נטען שהייצור עובד.** ‏ה-D1 ‏בייצור עדיין `num_tables: 0`; ‏הרצת המיגרציה שם
  ‏היא ‏פעולת המשתמשת. ‏עד שתרוץ — ‏האנדפוינטים ‏בייצור ‏ייפלו על DB ‏ריק.
- ❌ **‏לא נטען ש-`/api/messages` ‏יביא הודעות ימות ‏בייצור.** ‏רשימת ההיתר של הטוקן
  ‏כתובה ‏בדפוסי IPv4, ‏ו-Workers ‏יוצאים בלי שליטה על משפחת הכתובות ⇒ `API_KEY_ACL_REJECT`.
  ‏נדרש `::/0` ‏בממשק — ‏פעולת המשתמשת. ‏השדה `errors` ‏בתשובה ‏הוא ‏מה שיסגיר את זה.
- ❌ **‏לא נטען שהחנק ‏מדויק-לשנייה ‏בייצור.** ‏מקומית (miniflare, ‏תהליך אחד) ‏הקריאה
  ‏מיָדית ‏ולכן ‏המדידה חדה. ‏ב-Cloudflare KV ‏העקביות ‏היא ‏בסופו-של-דבר (‏וזו ‏בדיוק ‏הסיבה
  ‏לרצפת ה-60 ‏שנמדדה ב-‏עובדה 2) ⇒ ‏בין colos ‏החנק ‏הוא **best-effort**. ‏שני מצבי-הכשל
  ‏שלו זולים: ‏משיכה עודפת, ‏או תשובה ‏ישנה ‏בשנייה. **‏זה תכנון, ‏לא באג.**
- ❌ **‏לא נטען שאין ‏מרוץ ‏בין קריאות מקבילות.** ‏שתי קריאות ‏שנכנסות ‏באותו רגע ‏לפני
  ‏שהמפתח נכתב — ‏שתיהן ‏ימשכו. ‏אין נעילה, ‏וזה מקובל: ‏העלות ‏היא ‏קריאה אחת ‏מיותרת.
- ❌ **‏לא נטען ש-`MockKV`/`MockDB` ‏מכוסים ‏ע"י השער** — `vite dev` ‏בוחר D1 ‏ו-KV
  ‏אמיתיים (‏עובדה 3). ‏כיסוי ה-Mock ‏הוא ‏טסטי-יחידה ‏בלבד.
- ❌ **‏לא נטען ‏שהשער בודק ‏מול זדרמה האמיתית** — ‏ההזרעה ‏היא webhook ‏עם ‏חתימה ‏מקומית.
  (`/api/numbers` **‏כן** ‏פוגע ב-API ‏האמיתי של זדרמה — ‏קריאת-קריאה ‏בלבד.)
- ❌ **‏לא נטען שיש סנכרון מתוזמן.** ‏אם אף סוכן לא קורא — ‏אף הודעת ימות לא נכנסת ל-D1.
  ‏פער ידוע ‏ומחוץ ל-scope.
- ❌ **‏לא נטען ‏שהמפתח ‏נעלם ‏כשהחנק ‏פוקע.** `sync:last` ‏שורד ‏60 ‏שנ' (‏רצפת ה-TTL) ‏גם ‏כשהחנק
  5 ‏שנ'. ‏זה ‏בלתי-מזיק ‏**‏כי ‏ההחלטה ‏קוראת ‏את ‏הערך ‏ולא ‏את ‏עצם-הקיום** — ‏אבל ‏מי ‏שיסתכל ‏ב-KV
  ‏ויראה ‏מפתח ‏"‏חי"‏ ‏אחרי ‏שהחנק ‏פקע ‏לא ‏מצא ‏באג.
- 🔴 **‏שארית מוצהרת**: ‏`since` ‏מודד ‏מול `receive_date` **‏של הספק** (‏ימות) ‏או ‏זמן-הקליטה
  (‏זדרמה). ‏הודעת ימות ‏שנכנסה ל-D1 ‏באיחור ‏תיראה ‏"‏ישנה"‏ ‏לפי החלון. ‏זו ההתנהגות הנכונה
  ‏לסוכן ‏שמחכה לקוד, ‏אבל ‏היא ‏לא ‏"‏מתי זה הגיע אליי"‏.

---

## §6 — ‏סיכונים ‏ומיטיגציות

| # | ‏סיכון | ‏מקור | ‏מיטיגציה |
|---|---|---|---|
| 1 | 🔴 ‏העברת `throttleSec` ‏ל-`kv.set` ⇒ KV ‏זורק ‏והחנק ‏לא קיים | ‏עובדה 2 | `keyTtlSec()` ‏+ ‏טסט 10 ‏+ ‏מוטציה M4 ‏+ ‏הערה בקוד |
| 2 | ‏שורת-שער ‏שאינה יכולה להיכשל | ‏נתפס ‏בבניית השער (§0.6) | ‏כל 30 ‏השורות ‏אדומות על ה-base — ‏הפלט ‏מודבק |
| 3 | ‏53 ‏הודעות ימות ‏מזייפות ספירות | ‏עובדה 6 | ‏ספירה ‏ממוקדת ‏לפי טקסט-probe ‏עם nonce |
| 4 | `/api/numbers` = 1 ‏כי זדרמה נכשלת ‏בשקט | `zadarma.ts:52-55` | **‏בדיקת סביבה לפני ‏האשמת הקוד**: ‏חפש ‏בלוג `Zadarma: שגיאה בשליפת מספרי טלפון`. ‏נמדד היום: `HTTP 200`, ‏מספר אחד (‏עובדה 4) |
| 5 | ‏באג TZ ‏בלתי-נראה ‏במכונה ‏ומתפוצץ ‏בייצור | ‏עובדה 8 | `parseServerDate` ‏+ `TZ=UTC npm run test:unit` ‏+ ‏מוטציה M3 |
| 6 | ‏עריכת `.env` (symlink ‏לקובץ ‏של המשתמשת) | ‏מבנה ה-worktree | ‏knobs ‏רק ‏כמשתני-סביבה ‏בהשקה (‏עובדה 12). DoD 15 |
| 7 | ‏העתקת ראוטים ‏מהענף האחר ⇒ ‏שדות שלא קיימים | ‏פקודת-המשימה §9 | DoD 18 (grep ‏על `EnrichedMessage` ‏וחבריו) |
| 8 | ‏הריגת תהליך של סוכן אחר | ‏מכונה משותפת | ‏רק PID ‏שהשקת. `pkill`/`killall` ‏אסורים |
| 8‏א | **`kill $!` ‏משאיר ‏יתום ‏שמחזיק ‏את ‏הפורט** ⇒ ‏הריצה ‏הבאה ‏מודדת ‏שרת ‏ישן | ‏נמדד ‏פעמיים (‏זה ‏ייצר ‏את ‏ה-🔴 ‏של r1) | ‏מתכון ‏ההרמה/‏כיבוי ‏ב-§0: ‏ה-PID ‏מ-`ss`, ‏ואימות ‏שהפורט ‏שוחרר |
| 9 | `npm install` ‏נופל תחת Node 25 | `.npmrc: engine-strict=true` | `fnm use 22` ‏לפני install |
| 10 | ‏יבוא ‏בלי סיומת `.ts` ‏מפיל את `node --test` | ‏הסלייס הקודם | ‏סיומת ‏מפורשת ‏בכל יבוא ‏בין מודולי `pure` |
| 11 | ‏שינוי ‏שקט ‏בהתנהגות `refreshMessages` ⇒ ‏רגרסיה ב-UI | ‏החילוץ ב-C2 | ‏אותו קוד ‏בדיוק, ‏אותם לוגים; DoD 9 ‏ו-17 |
| 12 | ‏"‏ניקוי"‏ ‏עתידי ‏יחליף ‏את `formatPhone` ‏ב-`toLocalPhone` ‏וישבור ‏תצוגה | ‏אביגיל ‏ממצא 5: `'Bit4U'` → `'04'` | ‏הגוף **‏לא נגע**; ‏הערה ‏מפורשת ‏בקוד + `utils/phone.test.ts` ‏שמקבע ‏4 ‏מחלקות-קלט |
| 13 | ‏פורט ‏תפוס ⇒ ‏שער ‏מודד ‏שרת ‏זר ‏ומחזיר 404 ‏"‏אמין-למראה"‏ | ‏אביגיל ‏ממצא 1 (‏קרה ‏באמת) | ‏בדיקת `ss -ltnp` ‏לפני ‏השקה; ‏פורטי-גיבוי 5275/5276; ‏אין ‏הריגה ‏של PID ‏זר |
| 14 | ‏החלון ‏האפקטיבי ‏קטן ‏מ-`REFRESH_THROTTLE_SEC` | `syncThrottled` ‏חותם `now` **‏לפני** ‏המשיכה | ‏נמדד (‏אביגיל): ‏משיכת ‏ימות **79-298ms** ‏ל-53 ‏שורות ⇒ ‏פחות ‏מ-6% ‏מחלון ‏של 5 ‏שנ'. ‏אם ‏סעיף 6 ‏בשער ‏מתחיל ‏להבהב ‏בעתיד — ‏חפש ‏כאן, ‏זו ‏האטה ‏של ‏ימות |
| 15 | ‏החנק ‏חונק ‏גם ‏את ‏מסלול ה-UI | ‏עיצוב | `syncThrottled` ‏נקרא ‏**‏רק** ‏מהראוט. `+page.server.ts` ‏ממשיך ‏ב-`refreshMessages` |
| 16 | ‏שדה `errors` ‏מדליף פרטים | ‏הודעות ספק | ‏רק `provider` ‏ו-`message` ‏של השגיאה; ‏אין טוקנים ‏בהודעות ‏שנמדדו |

---

## §7 — ‏טריגרים לעצירה (‏עצור ושאל את מרדכי)

- **‏החנק דורש שינוי ‏בממשק `KVStore`** (`get`/`set`/`del`) — ‏פקודת-המשימה §6.1. ‏עצור.
  (‏המימוש ‏שבבריף **‏אינו** ‏דורש זאת. ‏אם הגעת לשם — ‏משהו אחר השתבש.)
- **‏מתברר שצריך לגעת בייצור** ‏כדי לאמת — §6.2. ‏עצור. `--remote` ‏אסור.
- **‏שורת-שער נראית לך שגויה.** ‏אל תשנה אותה לבד — ‏השער הוא המפרט. ‏הבא ‏מדידה ‏ותשאל.
- ‏השער ‏עובר **‏בלי** ‏שמימשת ‏את החנק, ‏או ‏שמוטציה M1/M2/M4 ‏אינה מפילה בדיוק ‏את השורות
  ‏שנאמרו — ‏לפני שאתה עוצר, ‏ודא שהרצת ‏על שרת ‏שהופעל מחדש ‏אחרי השינוי.
- ‏אתה רוצה להוסיף ‏עמודה, ‏אינדקס ‏או ‏מיגרציה. ‏לא בסלייס הזה.
- ‏אתה רוצה ‏לחנוק ‏גם ‏את `/api/numbers` ‏או ‏את מסלול ה-UI. ‏מחוץ ל-scope.
- **`6f64dc3` ‏אינו ‏קיים ‏אצלך** ‏ולא ‏ניתן ‏לגזור ‏את ‏ארבעת ‏הקבצים. ‏עצור — ‏אל ‏תכתוב ‏אותם
  ‏מחדש ‏מהזיכרון; ‏הטסטים ‏שנגזרים ‏איתם ‏הם ‏חצי ‏מהערך.
- ‏אתה ‏עומד ‏לשנות ‏את **‏גוף** `utils/phone.ts`. ‏לא — §9 ‏ש"פ 2, ‏זו ‏הייתה ‏טעות ‏של r1.
- ‏3+ ‏גישות לאותה בעיה, ‏אף אחת לא עבדה.

---

## §8 — Complexity

| ‏פרמטר | ‏ניקוד |
|---|---|
| ‏אנדפוינטים חדשים + ‏מודול סנכרון חדש | +2 |
| ‏המנגנון ‏שפקודת-המשימה ‏תיארה ‏הופרך ‏במדידה ⇒ ‏סטייה ‏מתועדת | +2 |
| ‏תלות ‏בשני ספקים חיים ‏בשער | +1 |
| ‏כיסוי טסטים ‏באזור ‏נמוך (‏אין טסטים ‏לראוטים) | +1 |
| TDD ‏מלא ל-`pure/*` ‏+ ‏שער ‏מוקשח ‏ומורץ ‏מראש | -1 |
| ‏אין שינוי סכימה ‏ואין שינוי ממשק | -1 |

**Score**: **6 / 10** → **Tier**: `calev` (light) ‏בסוף הסלייס.
**Verifier-phase**: ‏אין. ‏אימות מלא ‏אחרי Commit 4.

---

## §9 — ‏שאלות פתוחות ‏והחלטות

| # | ‏שאלה | ‏הכרעה | ‏חוסם? |
|---|---|---|---|
| 1 | ‏מנגנון החנק — TTL ‏או ‏השוואת-חותמות | ‏השוואת-חותמות ‏מעל ‏מפתח ‏עם ‏TTL ‏של ‏רצפה. ‏ראה ‏למטה | ❌ |
| 2 | ‏שני מנרמלי-טלפון ‏בריפו | ‏שניהם ‏נשארים, ‏עם ‏תפקידים ‏מוצהרים: `pure/phone.ts` = ‏השוואה, `utils/phone.ts` = ‏תצוגה (**‏גוף ‏לא ‏נגע**). ‏שינוי-כיוון ‏מ-r1 — ‏ראה ‏למטה | ❌ |
| 3 | `since` — ‏שניות ‏או ‏חותמת | **‏שניות אחורה** (‏מספר שלם ‏אי-שלילי), ‏כמו `limit`. ‏זה ‏מה שסוכן ‏שממתין לקוד ‏צריך, ‏וזה ‏מה שהשער מודד | ❌ |
| 4 | `sender` — ‏מספר ‏או ‏חיפוש טקסט | **‏מספר בלבד**, ‏נכשל סגור. ‏חיפוש טקסט ‏מחוץ ל-scope (‏פקודת-המשימה §2) | ❌ |
| 5 | ‏מבנה התשובה | `messages` ‏שטוח (‏מה שהשער סופר) + `count`/`total`/`synced`/`fetchedAt`/`errors`. **‏אין `grouped`** — ‏קיבוץ ‏הוא ‏עניין ה-UI, ‏וסוכן ‏רוצה ‏רשימה | ❌ |
| 6 | ‏ברירת מחדל ל-`limit` | 100 | ❌ |
| 7 | ‏האם `/api/numbers` ‏מסנכרן | ‏לא. ‏הוא ‏שואל ‏על מספרים, ‏לא ‏על הודעות | ❌ |

### ‏ש"פ 1 — ‏למה ‏לא ‏"‏ה-TTL ‏עצמו הוא החנק"‏ (‏הקריאה החשובה ביותר בבריף)

‏פקודת-המשימה §8א ‏מורה: «‏מפתח `sync:last` ‏ב-`KVStore` ‏עם `ttl = REFRESH_THROTTLE_SEC`
(‏ברירת מחדל 5)… **‏ה-TTL ‏עצמו הוא החנק** — ‏בלי חשבון זמנים».

**‏המדידה ‏מפריכה ‏את המנגנון, ‏לא את המטרה** (‏עובדה 2, ‏שתי מדידות בלתי-תלויות):

```
$ npx wrangler kv key put --local --binding SMS_INBOX ttlprobe hello --ttl 5
✘ [ERROR] KV PUT failed: 400 Invalid expiration_ttl of 5. Expiration TTL must be at least 60.

$ node (miniflare ‏ישירות)
ttl=5  → THROW: KV PUT failed: 400 Invalid expiration_ttl of 5. Expiration TTL must be at least 60.
ttl=60 → OK
```

‏זה ‏לא ‏מגבלה ‏של הסביבה המקומית: ‏זו ‏המגבלה ‏של Cloudflare KV ‏עצמו, ‏ש-miniflare ‏מחקה
‏נאמנה. ‏ו-`vite dev` **‏בוחר ‏את ה-KV ‏האמיתי** (‏עובדה 3) ⇒ ‏גם ‏מקומית ‏זה זורק.

**‏האם זה טריגר-עצירה §6.1?** ‏לא. §6.1 ‏מדבר על ‏"‏אם החנק ‏אינו ניתן למימוש ‏מעל `KVStore`
‏הקיים **‏בלי לשנות את הממשק**"‏. ‏הממשק `get(key)` / `set(key,value,ttl)` / `del(key)`
‏**‏מספיק לחלוטין** — ‏הוא ‏נשאר ‏בדיוק ‏כפי שהוא (DoD 16). ‏מה שהשתנה ‏הוא ‏**‏מי מחזיק את
‏הידיעה**: ‏לא ‏עצם-קיום-המפתח, ‏אלא ‏הערך שבתוכו.

**‏המנגנון שנבחר**, ‏ומה הוא ‏משמר ‏מהכוונה המקורית:

| ‏מה §8א ‏רצה | ‏האם ‏נשמר | ‏איך |
|---|---|---|
| ‏חנק ‏בטווח ‏שניות | ✅ | `REFRESH_THROTTLE_SEC` ‏ברירת מחדל 5, ‏נאכף ‏בהשוואה |
| ‏בלי ‏סחיפת שעון | ✅ | ‏מקור-זמן יחיד — ‏שעון השרת. ‏החותמת ‏נכתבת ‏ונקראת ‏באותה מערכת |
| ‏עובד ‏בין isolates | ✅ | ‏המצב ‏ב-KV, ‏לא בזיכרון התהליך |
| "‏בלי חשבון זמנים" | ❌ | ‏השוואה אחת: `now - last < sec*1000`. **‏זה מה שאי-אפשר ‏לקיים** |
| `fetchedAt` ‏אמיתי | ✅ **‏ואף ‏משתפר** | ‏הערך ‏**‏הוא** ‏החותמת ⇒ ‏קריאת-KV ‏אחת ‏נותנת ‏גם ‏את מצב החנק ‏וגם ‏את `fetchedAt`. ‏עם TTL-‏כמנגנון ‏היה צריך ‏לשמור ‏אותה ‏בכל מקרה |

**‏חלופות שנשקלו ונדחו**:

| ‏גישה | ‏למה נדחתה |
|---|---|
| `ttl=60` ‏כמנגנון (‏ולחיות ‏עם חנק של דקה) | ‏סותר ‏את ‏דרישת המשתמשת ‏המפורשת: «‏בטווח של שניות, ‏לא בטווח של דקות, ‏בגלל שהסוכן עכשיו מחכה להודעה» |
| ‏חנק ‏בזיכרון התהליך (‏משתנה מודול) | ‏לא שורד ‏בין isolates ‏ב-Workers — ‏בדיוק ‏מה ש-§8א ‏בא למנוע |
| ‏הוספת `setWithMs`/`expiresAt` ‏ל-`KVStore` | **‏שינוי ממשק** ⇒ ‏טריגר-עצירה §6.1 ‏אמיתי. ‏ונמנע ‏לחלוטין |
| ‏חנק ‏ב-D1 (‏טבלת מצב) | ‏שינוי סכימה, ‏מחוץ ל-scope, ‏ו-KV ‏הוא ‏הכלי ‏הנכון ‏למצב ‏בר-תפוגה |
| ‏לוותר ‏על החנק ‏ולמשוך תמיד | ‏פקודת-המשימה §1 — polling ‏תכוף ‏מציף ‏את ‏ימות |

### ‏ש"פ 2 — ‏שני מנרמלי טלפון, ‏והבאג שאסור להחזיר

‏פקודת-המשימה §7: `dest=05…` ‏חייב למצוא `972…`; `utils/phone.ts:formatPhone` ‏עושה
`972→0` ‏בלבד ‏ו**‏אינו מספיק** ‏להשוואה. ‏המימוש המלא קיים ‏בענף השני.

**‏מה שנבחר**: `src/lib/pure/phone.ts` ‏נכנס ‏כמנרמל ‏**‏של ‏השוואות**
(`nationalNumber` → ‏צורה ‏קנונית `559661922`; `phoneMatches` ‏מנרמל **‏את שני הצדדים**),
‏ו-`utils/phone.ts` **‏נשאר ‏בדיוק ‏כפי ‏שהוא** — ‏מנרמל ‏**‏של ‏תצוגה**. ‏שתי ‏פונקציות,
‏שני ‏תפקידים ‏מוצהרים, ‏אפס ‏שינוי ‏התנהגותי ‏ב-UI.

#### ‏שינוי-כיוון ‏מ-r1 — ‏מה ‏הפריך ‏את ‏ההחלטה ‏הראשונה

r1 ‏קבע `formatPhone = toLocalPhone(p) || p` ("‏מקור-אמת ‏אחד"‏), ‏וטען ‏שזה **"‏זהה ‏להיום
‏לכל קלט ‏שאינו מספר"‏**. ‏אביגיל ‏הפריכה ‏במדידה: ‏הטענה ‏נכונה ‏רק ‏לקלט ‏**‏בלי ‏אף ‏ספרה**.

| ‏קלט | ‏היום | ‏אחרי ‏ה-delegate ‏של r1 | ‏מי ‏רואה ‏את ‏זה |
|---|---|---|---|
| `'Bit4U'` (sender-ID ‏אלפאנומרי) | `'Bit4U'` | **`'04'`** | `Message.svelte:33` — «‏מאת:» |
| `'12125551234'` (‏מספר ‏זר) | ‏כפי ‏שהוא | **`'012125551234'`** | ‏אותו ‏מקום |

‏המנגנון: `digitsOnly('Bit4U')` → `'4'` → `toLocalPhone` → `'04'` — ‏מחרוזת ‏**‏לא-ריקה**,
‏ולכן `||` ‏לא ‏חוסם ‏אותה. ‏אביגיל ‏גם ‏מדדה ‏שהמחלקה ‏הזאת ‏**‏חיה ‏בנתונים ‏האמיתיים**:
‏בין 53 ‏הודעות ‏ימות ‏יש ‏שולחים `WhatsApp`, `Teamsale`, `Google`, `Apple`. ‏אף ‏אחד ‏מהם
‏אינו ‏נושא ‏ספרה **‏היום** — ‏כלומר ‏צילום-המסך ‏של DoD 9 ‏היה ‏יוצא ‏ירוק, ‏והרגרסיה ‏הייתה
‏מגיעה ‏עם ‏השולח ‏הבא. **‏בדיוק ‏סוג ‏הבאג ‏שאי-אפשר ‏לתפוס ‏בדיעבד.**

#### ‏למה ‏"‏שתי ‏פונקציות"‏ ‏אינו ‏חוב ‏שקט

‏החשש ‏של r1 ‏היה ‏נכון — ‏שני ‏מנרמלים ‏מתפצלים ‏בשקט. ‏שלוש ‏הגנות ‏מחליפות ‏את ‏ה-delegate:

1. **‏הערה ‏בגוף ‏הקוד** (Commit 1) ‏שאוסרת ‏השוואה ‏דרך `formatPhone` ‏ומפנה ‏ל-`phoneMatches`.
2. **`utils/phone.test.ts`** — ‏מקבע ‏את ‏ההתנהגות ‏הקיימת, ‏כולל `'Bit4U'`, ‏כדי ‏ש"‏איחוד"‏
   ‏עתידי ‏ייפול ‏בטסט ‏ולא ‏במסך ‏של ‏המשתמשת.
3. **‏הערת-‏זוגיות ‏מעל `groupMessagesByPhone`** (Commit 2) — ‏זו ‏ההגנה ‏שחסרה ‏ב-r2.

#### ‏תיקון ‏עובדתי ‏מ-r2: ‏"‏אין ‏נתיב ‏שבו ‏השוואה ‏נוגעת ‏ב-`utils/`"‏ ‏היה ‏**‏שגוי**

‏אביגיל ‏הפריכה ‏ב-grep ‏אחד: `sms-service.ts:98` ‏עושה `const dest = formatPhone(msg.destination);`
‏ומשתמש ‏בו ‏**‏כמפתח-מילון** ‏מול ‏דליים ‏שנבנו ‏ב-`formatPhone` ‏בשורות 73 ‏ו-78. ‏מפתח-מילון ‏הוא
‏השוואת-שוויון. ‏כלומר ‏יש ‏נתיב ‏כזה, ‏והוא ‏בקוד ‏ש-§2 ‏אוסר ‏לשנות.

**‏האבחנה ‏הנכונה ‏אינה ‏"‏איפה"‏ ‏אלא ‏"‏איך"‏:**

| ‏סוג ‏השוואה | ‏דוגמה | ‏דרך `formatPhone`? |
|---|---|---|
| **‏סימטרית** — ‏שני ‏הצדדים ‏עוברים ‏את ‏**‏אותו** ‏מנרמל | `groupMessagesByPhone`: `:73/:78` ‏מול `:98` | ✅ ‏תקין ‏היום ‏ונשאר |
| **‏א-סימטרית** — ‏קלט ‏חיצוני ‏מול ‏ערך ‏מאוחסן | `dest=0559661922` ‏מול `972559661922` ‏ב-D1 | ❌ **‏זה ‏הבאג.** ‏רק `phoneMatches` |

‏לכן ‏ההערה ‏ב-Commit 1 ‏נוסחה ‏מחדש (‏"‏אסור ‏להשוות ‏דרכה ‏**‏קלט ‏חיצוני ‏מול ‏ערך ‏מאוחסן**"‏),
‏ולכן ‏נוספה ‏הערת-הזוגיות ‏ב-`sms-service.ts`: ‏מה ‏שמסוכן ‏שם ‏אינו ‏השימוש ‏אלא ‏**‏החלפה ‏של
‏צד ‏אחד ‏בלבד**. ‏הטסט ‏של ‏נקודה 2 ‏מקבע ‏פונקציה; ‏ההערה ‏מקבעת ‏את ‏הזוג.

#### ‏למה ‏לא ‏להסתפק ב-`formatPhone` ‏בשני הצדדים ‏של ההשוואה

‏הוא ‏לא ‏מטפל ‏במקפים, ‏ברווחים, ‏ב-`dest` ‏שמגיע ‏כמספר ‏ולא ‏כמחרוזת, ‏ובסיומת ‏חלקית —
‏וכל ‏אחד ‏מאלה ‏מחזיר ‏את ‏הבאג. `phoneMatches` ‏נבדק ‏על ‏כולם ‏בטסטים ‏שנגזרים ‏איתו.

#### ‏מה ‏זה ‏אומר ‏על ‏הקיבוץ ‏ב-UI

`groupMessagesByPhone` ‏מקבץ ‏לפי `destination` (‏תמיד ‏מספרי, ‏תמיד `972…`) ‏ולכן ‏לא ‏היה
‏נפגע ‏גם ‏מה-delegate — ‏הפגיעה ‏הייתה ‏ב-`source` ‏שמוצג. ‏זו ‏הסיבה ‏ש-DoD 9 ‏לבדו ‏לא ‏היה
‏מספיק, ‏ושהטסט ‏של ‏נקודה 2 ‏הוא ‏ההגנה ‏האמיתית.

---

## ‏סטיות מהתכנון (‏מתעדכן ע"י אליעזר)

<!-- ‏כתוב כאן ‏כל סטייה, ‏עם ‏הסיבה ‏והמדידה ‏שהובילה אליה. -->
