# ‏סלייס `ingest-worker` — ‏בריף

> **‏תאריך**: 2026-08-23 · **‏גרסה**: r1
> **‏סוג מסמך**: ‏בריף ביצועי לסלייס — ‏לא תוכנית טרום-בריף
> **‏אימות אביגיל**: r1 🟡 USABLE-AFTER-FIX (9 ‏ממצאים, 2 🔴) → **‏כולם הוטמעו** ‏והתיקונים **‏נמדדו**.
> ‏דוח: `…/reports/InboxSMS/ingest-worker-avigail.md`. ‏סבב **‏אחד בלבד** ‏לפי ‏פקודת-המשימה §5 —
> ‏המשקל עובר לכלב ‏ולאביגיל-על-הדיף אחרי הביצוע.
> **Dispatch**: ‏מותר לאליעזר רק אחרי `READY`.
> **Complexity**: **8/10** (verifier: **heavy** — `calev-heavy`, ‏בדיקת-שלב אחרי קומיט 4)
> **‏תלויות (`depends_on`)**: `[]`
> **Base**: ‏**‏קצה** ‏הענף `integration/run-ingest-worker` (‏בזמן הכתיבה: `dd51418`).
> ‏הבסיס כולל את `utc-timestamps` ‏שטרם מוזג ל-master — ‏אל תסתעף מ-`master`.
> **‏פקודת-המשימה**: `plans/missions/ingest-worker.md` — ‏קרא אותה, ‏היא הגבולות.
> **‏דוחות**: `/home/user/Projects/brief-driven-slices/main/reports/InboxSMS/`

---

## ‏מה השתנה אחרי סבב אביגיל (r1 — ‏ממוקד-הנחות, 9 ‏ממצאים, **2 🔴**)

> ‏פקודת-המשימה §5: **‏סבב אחד בלבד**, ‏ושאלה אחת — «‏לכל טענה עובדתית, ‏מה הפקודה
> ‏שמוכיחה אותה?». ‏המשקל עובר לאימות שאחרי הביצוע (‏כלב מלא, ‏ואז אביגיל על ה**‏דיף**).
>
> **‏מה שהחזיק**: ‏אביגיל שחזרה במדידה עצמאית את עובדות 1, 2, 4, 5, 7, 11, 12, 16, 18,
> 19, 20 — ‏כולן עמדו, ‏עד כדי מחרוזת-השגיאה. **‏מה שלא החזיק — ‏כולו ברתמת-האימות.**

| ‏ממצא | ‏מה תוקן |
|---|---|
| 🔴 1 — **‏חמש שורות §5 ‏החדשות עברו ‏ירוקות על הבסיס** (‏בלי Worker, ‏בלי binding), ‏כולל זו שהבריף כינה «‏מוכיחה את כל השרשרת». ‏הסיבה: ‏הראוט הקיים ב-Pages כבר עושה היום את כל הרצף | ‏ה-Worker חותם **‏כל** ‏תגובה ב-`X-Ingest-Worker: sms-inbox-ingest` ‏והפרוקסי מעביר אותה; ‏השורות בודקות `<status>/<header>` ‏בקריאה אחת. **‏נמדד אדום על הבסיס**: `200/-`, `401/-`, `400/-`, `200/-` |
| 🔴 2 — **`שורות ימות >= 50` ‏אינה מסוגלת להיכשל**: §0 ‏צעד 3 ‏מעתיק D1 ‏שכבר בו 54 | §9 ‏מוחק את **‏חמש** ‏שורות ימות האחרונות ‏ובודק שהמשיכה מחזירה אותן (`gt`). ‏נמדד: `49 → 54` ⇒ `yes` |
| 🟡 3 — `grep -rn "server/providers"` ‏מכסה 1 ‏מ-3 ‏אתרי-שימוש; ‏שניים יבוא **‏יחסי** | ‏דפוס רחב + ‏בדיקת קיום התיקייה. ‏נמדד אדום בבסיס: `2` ‏ו-`EXISTS` |
| 🟡 4 — DoD 10 ‏התנגש עם החנק: `/api/messages` ‏מחזיר `errors: []` ‏בלי למשוך | DoD 10 ‏בודק `errors` ‏ב-`/api/sync` (‏שאינו חנוק), ‏ו-`/api/messages` ‏רק ל-200 |
| 🟡 5 — `getPhoneNumber()` ‏סינכרונית, ‏נקראת inline, **‏ו-`data.phoneNumber` ‏אינו נצרך באף `.svelte`** | **‏לא נוגעים בה.** ‏נשארת `env.API_USERNAME`. ‏הנימוק המלא בקומיט 4 ‏ובש"פ 8 |
| 🟡 6 — ‏קדימות ה-IP ‏הוצגה הפוך ‏ונקראה "‏שורה בשורה" | ‏החתימה של `verifyZadarma` ‏מקבלת `forwardedFor` ‏בנפרד, ‏והכלל נכתב במפורש: `forwardedFor \|\| clientIp` |
| 🟢 7-9 — «16 ‏מפתחות ב-.env» (‏בפועל 14 + 2 bindings) · «‏grep ‏מחזיר 3» (‏בפועל 2) · «Node 22 ‏חובה כי engine-strict» | ‏שלושתם תוקנו. ‏השלישי הפך ל**‏משיכת-טענה**: ‏מדדתי, `npm run build` **‏עובר** ‏תחת 25.9.0 |

---

## §0 — Pre-flight

### ‏תלויות

‏אין. `depends_on: []`. ‏הסלייס בנוי ישירות על ענף-ההרצה, ‏שכולל כבר את
`m2m-api-on-d1`, `d1-migration-dedup`, `dedup-by-provider` ‏ו-`utc-timestamps`.

### Worktree — ‏ארבעה צעדים, ‏ואף אחד אינו אופציונלי

```bash
cd /home/user/Projects/InboxSMS
git worktree add .worktrees/ingest-worker -b slice/ingest-worker integration/run-ingest-worker
cd .worktrees/ingest-worker

# 1. .env אינו ב-git ⇒ אינו קיים ב-worktree חדש. גם השער וגם ה-Worker לא יעבדו בלעדיו.
ln -s ../../.env .env

# 2. node_modules (Node 22 — ראה "גרסת Node" למטה. **אינו** דרישה קשיחה)
eval "$(fnm env --shell bash)"; fnm use 22        # → v22.23.2
npm install        # fallback מותר: ln -s ../../node_modules node_modules (תעד כסטייה)

# 3. 🔴 העתקת מצב ה-D1 המקומי — חובה. ‏`.wrangler/state` הוא פר-worktree ומתחיל ריק,
#    ובלעדיו כל שאילתת D1 בשער מחזירה ERR ("no such table: messages").
mkdir -p .wrangler && cp -r ../../.wrangler/state .wrangler/state
npx wrangler d1 execute sms-inbox-db --local \
  --command="SELECT provider,count(*) n FROM messages GROUP BY provider"
# ‏נמדד בצ'קאאוט הראשי 23/08 11:05 — yemot n=54 · zadarma n=2. ‏המספרים גדלים עם הזמן;
# ‏הדרישה היא שהטבלה קיימת ו-yemot ≥ 50.

# 4. ‏ודא שהבסיס אדום כצפוי — לפני שאתה כותב שורת קוד אחת (‏ראה §0ג)
```

> ⚠️ `.env` **‏מכיל אישורים אמיתיים של המשתמשת**. ‏אל תדפיס את תוכנו, ‏אל תעתיק ממנו
> ‏ערכים לקוד/‏לוגים/‏דוחות/‏קומיטים, **‏ואל תערוך אותו** — ‏הוא symlink ‏לקובץ האמיתי.
> ‏מותר להעביר אליו **‏נתיב** (`--env-file .env`), ‏ולבדוק **‏אורך** ‏של ערך, ‏לא ערך.

### ‏גרסת Node — ‏ומשיכה של טענה שהתגלתה כשגויה

‏ברירת המחדל במכונה: **Node 25.9.0**; ‏עם `fnm use 22` → **22.23.2**.

> 🔴 **‏הבריף הקודם ‏ופקודת-ההרצה טענו ש-`npm run build` "‏דורש Node 22" ‏ו"‏נופל תחת 25".**
> **‏מדדתי — ‏הטענה אינה משתחזרת**: ‏בצ'קאאוט הראשי, `dd51418`, ‏עם `node -v` = `v25.9.0`,
> `npm run build` → `✓ built in 5.46s`, **exit 0**; ‏ותחת 22.23.2 → `✓ built in 7.32s`, exit 0.
> ‏גם ההסבר שנלווה לטענה («`.npmrc` ‏מכיל `engine-strict=true`») ‏אינו מחזיק — ‏אין
> `engines` ‏ב-`package.json` (‏אביגיל r1, ‏ממצא 9).
>
> **‏המשמעות המעשית**: ‏השתמש ב-Node 22 ‏כי זו הגרסה שכל הסלייסים הקודמים נמדדו
> ‏עליה, ‏ולכן היא הפחות-מפתיעה — ‏אבל **‏אל תדווח "‏הבנייה נכשלה" ‏כתקלת-סביבה
> ‏לפני שקראת את השגיאה**. ‏הסייג היחיד שלא נבדק: ‏התקנה **‏נקייה** ‏תחת 25.

```bash
eval "$(fnm env --shell bash)"; fnm use 22    # → v22.23.2
```

`npm run check`, `npm run test:unit`, `wrangler dev` ‏והשער עובדים בשתי הגרסאות.

### ‏פורטים ותהליכים — ‏גבול קשיח

| ‏פורט | ‏מי | ‏מה מותר |
|---|---|---|
| 4000 | ‏תהליך של סוכן אחר | **‏לא לגעת. ‏לא להרוג. ‏לא לתפוס.** |
| 4221 | ‏הערך של `$PORT` ‏בסביבה | ‏לא לגעת. ‏**‏לכן `GATE_PORT` ‏ולא `PORT`** |
| 5173 | `vite dev` ‏**‏של המשתמשת** (‏נמדד: pid 3234750, cwd = ‏הצ'קאאוט הראשי) | ‏לא להרוג. ‏אל תשתמש בו. ‏אל תשלח אליו סנכרון |
| **5274, 5277-5282** | ‏מאגר ה-Pages שלך | ‏בחר **‏פנוי**: `ss -ltnH "sport = :<p>"` ‏ריק |
| **8801-8806** | ‏מאגר ה-Worker שלך | ‏אותו כלל. ‏גם `inspector-port` (9801-9806) ‏חייב להיות פנוי |

❌ **`pkill` / `killall` ‏אסורים לחלוטין.** ‏הרוג רק PID ‏שאתה השקת, ‏ורק אחרי
‏שווידאת `readlink -f /proc/<pid>/cwd` = `$(pwd -P)`.

### ‏איך להריץ — ‏שני שרתים, ‏ושניהם מתוך ה-worktree

```bash
# ── ‏בחירת פורטים (‏בכל shell ‏חדש מחדש) ──
for P in 5274 5277 5278 5279 5280; do ss -ltnH "sport = :$P" | grep -q . || break; done
for W in 8801 8802 8803 8804 8805; do ss -ltnH "sport = :$W" | grep -q . || break; done
export GATE_PORT=$P GATE_WORKER_PORT=$W
echo "GATE_PORT=$GATE_PORT GATE_WORKER_PORT=$GATE_WORKER_PORT"

# ── ‏ה-Worker. 🔴 `--persist-to` אינו קישוט — ראה עובדה 11 ──
eval "$(fnm env --shell bash)"; fnm use 22
CI=1 npx wrangler dev -c workers/ingest/wrangler.jsonc \
  --persist-to "$PWD/.wrangler/state" \
  --env-file "$PWD/.env" \
  --port "$GATE_WORKER_PORT" --inspector-port "$((GATE_WORKER_PORT+1000))" \
  --test-scheduled > "/tmp/ingest-worker-$GATE_WORKER_PORT.log" 2>&1 &
for i in $(seq 1 60); do ss -ltnH "sport = :$GATE_WORKER_PORT" | grep -q . && break; sleep 1; done

# ── ‏שרת ה-Pages ──
NODE_OPTIONS=--dns-result-order=ipv4first \
  npx vite dev --port "$GATE_PORT" --strictPort > "/tmp/ingest-dev-$GATE_PORT.log" 2>&1 &
for i in $(seq 1 40); do ss -ltnH "sport = :$GATE_PORT" | grep -q . && break; sleep 1; done

./dev/gate-ingest.sh          # ‏אם לא הרמת נכון — ‏הוא יגיד ABORT ‏ולמה

# ── ‏כיבוי: **רק** PID שה-cwd שלו הוא התיקייה הזאת ──
ME="$(pwd -P)"
for PP in "$GATE_PORT" "$GATE_WORKER_PORT"; do
  for pid in $(ss -ltnpH "sport = :$PP" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
    [ "$(readlink -f /proc/$pid/cwd)" = "$ME" ] && kill "$pid" || echo "‏מדלג על $pid — ‏אינו שלך"
  done
done; sleep 3
for PP in "$GATE_PORT" "$GATE_WORKER_PORT"; do ss -ltnH "sport = :$PP" | grep -q . && echo "$PP ‏עדיין תפוס" || echo "$PP ‏שוחרר"; done
```

> ✅ **‏סדר ההרמה אינו משנה** — ‏פרוקסי-הפלטפורמה של Pages קולט Worker שעלה
> **‏אחריו**, ‏בלי restart, ‏ו-reload של ה-Worker אינו שובר את ה-binding (‏עובדה 6).
>
> 🔴 **‏שתי מלכודות-אבחון ‏שכבר עלו בפועל — ‏שתיהן נראות כמו באג בקוד ‏ואינן:**
>
> 1. **`--env-file` ‏יחסי ⇒ ‏Worker בלי סודות, ‏בשקט** (‏עובדה 21). ‏הסימפטום:
>    `POST חתום → 401`, `/internal/* → 503`. **‏האבחון בן השנייה** — ‏בלוג ההרמה,
>    ‏בלוק `Your Worker has access to the following bindings:` ‏חייב למנות
>    ‏את משתני הסביבה, ‏לא רק את `env.SMS_DB`. ‏אין שם משתנים ⇒ ‏הנתיב שגוי.
> 2. **‏רישום ה-dev registry ‏נעלם ⇒ 503 ‏מה-binding ‏בזמן שהכול "‏חי"** (‏עובדה 22).
>    ‏קורה כשסשן `wrangler dev` ‏אחר **‏באותו שם** ‏נסגר ‏ומוחק את הקובץ המשותף.
>    ‏אבחון: `ls ~/.config/.wrangler/registry/` — ‏חייב להכיל `sms-inbox-ingest`.
>    ‏ריפוי: ‏הרם מחדש את ה-Worker שלך. ‏מניעה: ‏אל תריץ שני Workers באותו שם
>    ‏במקביל (‏ל-Worker של הדיבאג ב-`gate-dedup.sh` ‏יש `--name` ‏אחר בדיוק בגלל זה).

| ‏מה | ‏פקודה | ‏בסיס נמדד |
|---|---|---|
| ‏שער הסלייס | `./dev/gate-ingest.sh` | **12 ‏שורות: 10 ‏אדומות, 2 ‏ירוקות** (‏עובדה 17) |
| typecheck ‏של Pages | `npm run check` | `0 errors, 0 warnings` |
| typecheck ‏של ה-Worker | `npx tsc -p workers/ingest/tsconfig.json --noEmit` | ‏אין עדיין — ‏נוצר בקומיט 2 |
| ‏יוניט | `npm run test:unit` | `101 pass, 0 fail` |
| build | `fnm use 22 && npm run build` | `✓ built`, exit 0 — **‏גם עם `services` ‏ב-wrangler.jsonc** (‏עובדה 18) |
| ‏שאילתת D1 | `npx wrangler d1 execute sms-inbox-db --local --command="…"` | **‏רק `--local`. `--remote` ‏אסור** (‏פקודת-המשימה §3.1) |

### Reading list

**must-read**:
- `plans/missions/ingest-worker.md` — ‏הגבולות
- `plans/pre-briefs/ingest-worker.md` — ‏המניע
- `src/routes/api/webhook/[provider]/+server.ts` · `src/lib/server/providers/{zadarma,yemot}.ts`
- `src/lib/server/{sms-service,sync}.ts` · `src/lib/server/db/{index,d1,dedup}.ts`
- `dev/gate-ingest.sh`

**reference**: `docs/decisions/InboxSMS.md` (‏חוב פתוח + ‏לקחים) · `src/hooks.server.ts`

### ‏מקורות חיצוניים — ‏עיגון

| ‏מקור | ‏מסקנה מחייבת-עיצוב | ‏איך אומת |
|---|---|---|
| Cloudflare Pages Functions — Service bindings | `services` ‏הוא שדה **‏נתמך** ‏בקונפיג של Pages; ‏הקריאה פנימית, ‏בלי טוקן | ‏לא הסתמכנו על התיעוד — ‏נמדד בקוד ובריצה (‏עובדות 2, 4) |
| Cloudflare Workers — Cron Triggers | ‏פיצ'ר של Workers, ‏לא של Pages | ‏פקודת-המשימה §8א (‏מדידת המשתמשת) |
| ‏ימות המשיח `GetIncomingSms` | `{token, limit}` ‏ב-POST JSON; ‏מחזיר `{responseStatus, rows[]}` ‏עם `receive_date` **‏ערום בשעון ישראל** | ‏נמדד חי מתוך workerd (‏עובדה 15) |
| ‏זדרמה — webhook | ‏אין retry, ‏אין API ‏לשליפה ⇒ **‏כל 500 = ‏אובדן** | ‏פקודת-המשימה §8א |

---

## §0א — ‏הבסיס העובדתי  🔴 ‏כל שורה נמדדה, ‏עם הפקודה שהפיקה אותה

> ‏פקודת-המשימה §5: ‏אביגיל נשלחת לשאלה **‏אחת** — «‏לכל טענה עובדתית, ‏מה הפקודה
> ‏שמוכיחה אותה?». ‏זו הטבלה שהיא נשלחת אליה. ‏מה שאין בה — ‏אינו טענה של הבריף.
> ‏הכול נמדד ב-23/08 ‏בין 10:50 ל-11:15, ‏מהצ'קאאוט הראשי, ‏על `dd51418`.

| # | ‏העובדה | ‏המדידה |
|---|---|---|
| 1 | `wrangler 4.72.0` · `@sveltejs/adapter-cloudflare 7.2.8` · Node ‏ברירת-מחדל 25.9.0, ‏עם fnm → 22.23.2 | `node -e "console.log(require('./node_modules/wrangler/package.json').version)"` · `node -v` |
| 2 | **`services` ‏הוא שדה נתמך בקונפיג של Pages** ‏ב-wrangler 4.72.0 | `grep -n "supportedPagesConfigFields = \[" -A45 node_modules/wrangler/wrangler-dist/cli.js` → ‏שורה 9169 `"services",` |
| 3 | ‏ב-dev, adapter-cloudflare בונה את `platform.env` ‏ע"י `getPlatformProxy` ‏של wrangler | `grep -n "getPlatformProxy" node_modules/@sveltejs/adapter-cloudflare/index.js` → 6, 185 |
| 4 | **Service binding עובד מקומית**: ‏קונפיג Pages עם `services` → `p.env.INGEST.fetch(...)` ‏מגיע ל-`wrangler dev` ‏רץ, ‏עם שיטה ונתיב | ‏שני קונפיגים ב-`/tmp`, `wrangler dev --port 8801`, ‏ואז `getPlatformProxy({configPath})` → `BINDINGS=["INGEST"]`, `SB_STATUS=200`, `SB_BODY={"from":"probe-ingest","path":"/api/webhook/zadarma","method":"POST"}` |
| 5 | **‏יעד שאינו רץ → 503, ‏לא חריגה.** ‏הגוף: `Couldn't find a local dev session for the "default" entrypoint of service "…" to proxy to` | ‏אותו פרוב מול `service: "no-such-worker-xyz"` → `STATUS=503` |
| 6 | **‏פרוקסי חי קולט Worker שעלה אחריו**, ‏בלי restart | ‏פרוב שהחזיק את הפרוקסי 20 ‏שניות: `T0(worker-down) STATUS=503` → ‏הרמת Worker → `T1(after-start) STATUS=200` → `T2 STATUS=200` |
| 7 | 🔴 **`env.INGEST.fetch(request)` — ‏הצורה שבתיעוד — ‏נכשלת ב-dev**: `TypeError [ERR_INVALID_URL]: input '[object Request]'` (miniflare/dist/src/index.js:71851) | ‏פרוב שהעביר אובייקט `Request` ‏שלם. ⇒ **‏חובה `(url, init)`** |
| 8 | ‏בצורת `(url, init)`: `Signature`, `CF-Connecting-IP` ‏ו-`content-type` **‏מגיעים ל-Worker**, ‏גוף multipart עובר, ‏וטקסט **‏עברי שורד** ‏גם כ-`arrayBuffer` ‏וגם כ-`text` | `HDRS={… "cf-connecting-ip":"185.45.152.40" … "signature":"SIG-ABC"}` · `A_BODY`/`B_BODY` ‏החזירו `result":"{\"text\":\"שלום עולם 123\"…}"` |
| 9 | ⚠️ **‏השמטת `content-type` ‏שוברת את `formData()`** ‏בצד ה-Worker: `Unrecognized Content-Type header value. FormData can only parse the following MIME types: multipart/form-data…` | ‏אותו פרוב, ‏מסלול ג' → `C_STATUS=422` |
| 10 | `wrangler dev` **‏מזריק `cf-connecting-ip` ‏לבדו** — `::1` ‏ל-curl ‏אל localhost. ‏ו-`.env` ‏מתיר `ZADARMA_ALLOWED_IPS=127.0.0.1,::1` ⇒ ‏אימות ה-IP ‏עובר מקומית **‏בלי טריקים** | Worker-פרוב שמחזיר את כל הכותרות: `"cf-connecting-ip": "::1"` · `grep '^ZADARMA_ALLOWED_IPS=' .env` |
| 11 | 🔴 **`--persist-to` ‏הוא חובה.** `wrangler dev -c <dir>/wrangler.jsonc` **‏מהשורש** ‏פותר את ה-persist **‏יחסית לתיקיית הקונפיג** ⇒ ‏ה-Worker כותב ל-D1 ‏אחר: `D1_ERROR: no such table: messages`, ‏ו-`d1 execute --local` ‏מהשורש מחזיר `n=0`. ‏עם `--persist-to "$PWD/.wrangler/state"` → `n=1` | ‏שתי הרצות של אותו Worker-פרוב, ‏עם ובלי הדגל, ‏ואחריהן `SELECT count(*) … WHERE message='PROBEROW-C'` / `'PROBEROW-D'` |
| 12 | **‏ה-Worker מריץ קוד קיים מ-`src/` ‏כמות שהוא**: `D1MessageStore` (→`dedup.ts`→`logger.ts`/pino) ‏כתב וקרא מ-D1 ‏המקומי; `node:crypto.createHmac` ‏ו-`Buffer` ‏עובדים; ‏יבוא יחסי **‏עם ובלי סיומת `.ts`** ‏נבנה | Worker-פרוב שייבא `../../src/lib/server/db/d1.ts` ‏ו-`./helper` → `{"total":58}` ‏ו-`extensionless-ok` |
| 13 | `--test-scheduled` + `GET /__scheduled` → **200** ‏וה-handler רץ (`SCHEDULED_RAN cron=`); ‏**‏וכשה-handler זורק → 500** | `curl /__scheduled` → `Ran scheduled event` HTTP=200 · ‏ואז `?cron=THROW` → `Error: boom` HTTP=500 ⇒ **‏שורת השער יכולה להיכשל** |
| 14 | `--env-file /path/.env` ‏מזריק את משתני ה-.env ‏ל-Worker. ‏ב-`.env` ‏יש **14** ‏השמות; `Object.keys(env)` ‏בתוך ה-Worker החזיר **16** — ‏אותן 14 ‏ועוד שני ה-bindings (`SMS_DB`, `SMS_INBOX`). `ZADARMA_SECRET` ‏באורך 20. ‏ו-`--var K:V` ‏עובד לצידו, ‏ו-`--name X` ‏מחליף את השם **‏ברישום ה-dev registry** | `/probe/env` → `hasSecret=True secretLen=20`, ‏ו-`keys` ‏באורך 16 ‏הכולל את `SMS_DB`/`SMS_INBOX` · ‏ובקובץ `grep -c '='` ‏על שורות שאינן הערה → 14 · ‏הרצה עם `--name probe-base-debug --var DEBUG_WEBHOOK_RAW:1` → `{"flag":"1","hasSecret":true}` ‏ו-`ls ~/.config/.wrangler/registry` → `probe-base-debug` |
| 15 | **‏משיכת ימות עובדת מתוך workerd** ‏מול ה-API ‏החי: `http=200 status=OK count=54`, ‏שדות `source,destination,message,receive_date`, ‏ו-`receive_date` ‏ערום בשעון ישראל (`2026-08-23 09:57:06`). `limit=500` ‏מתקבל ‏ומחזיר את אותן 54 | Worker-פרוב שקרא ל-`GetIncomingSms` ‏עם `limit=100` ‏ואז `limit=500` |
| 15ב | ⚠️ **‏מה שעובדה 15 ‏לא מוכיחה**: ‏המאגר קטן מ-100 ‏שורות, ‏ולכן ההעלאה ל-500 **‏אינה ניתנת לאימות התנהגותי היום**. ‏מה שנמדד: `limit=500` ‏אינו נדחה ‏ואינו מקצץ. ‏שאר הטענה (`limit` ‏אינו תקרת-ספק, `offset/page/from` ‏נזנחים) ‏היא **‏מדידת המשתמשת** ‏ב-§8א ‏של פקודת-המשימה, 22/08 | — |
| 16 | ‏רישום ה-dev registry הוא **‏גלובלי, ‏לפי שם בלבד**: `~/.config/.wrangler/registry/<name>`, ‏ובקובץ יש `port` ‏פנימי בלבד — **‏אין pid ‏ואין cwd** ⇒ ‏אי אפשר לאמת בעלות מהרישום | `ls ~/.config/.wrangler/registry/` · `cat …/probe-ingest` |
| 17 | **‏בסיס השער: 10 ‏אדומות, 2 ‏ירוקות.** ‏השתיים: `/api/messages` → 200 ‏ובלי מפתח → 401 | `GATE_PORT=5277 GATE_WORKER_PORT=8803 ./dev/gate-ingest.sh` ‏עם vite dev **‏שלי** ‏על 5277 ‏ובלי Worker על 8803 → `GATE: FAIL` ‏עם בדיוק 10 ✗ |
| 18 | ‏בסיסים ירוקים: `npm run check` → `0 errors and 0 warnings` · `npm run test:unit` → `101 pass, 0 fail` · `npm run build` → `✓ built`, exit 0 — **‏גם תחת 22.23.2 ‏וגם תחת 25.9.0**, **‏וגם כש-`services` ‏מוסף ל-`wrangler.jsonc`** | ‏שלוש הפקודות. ‏ל-build: `services` ‏הוסף זמנית → `✓ built in 7.32s` (‏Node 22), ‏ואז `wrangler.jsonc` ‏שוחזר ‏ו-`git status` ‏נקי; ‏ובנפרד תחת 25.9.0 → `✓ built in 5.46s`. ⚠️ ‏זו **‏הפרכה** ‏של הטענה "‏הבנייה דורשת Node 22" |
| 19 | ‏ב-Pages ‏המיוצר, `getClientAddress()` **‏הוא** `cf-connecting-ip`; ‏ב-`vite dev` ‏הוא `req.socket.remoteAddress` | `grep -n "getClientAddress" -A4 node_modules/@sveltejs/adapter-cloudflare/files/worker.js` → `req.headers.get("cf-connecting-ip")` · ‏ו-`…/kit/src/exports/vite/dev/index.js:522` |
| 21 | 🔴 **`--env-file` ‏נפתר גם הוא ‏יחסית לתיקיית הקונפיג, ‏והכישלון שקט.** `--env-file .env` ‏מתוך שורש ה-worktree ⇒ ‏אפס משתני-סביבה, ‏בלי אזהרה ‏ובלי חריגה — ‏רק Worker בלי סודות ‏ושער שנראה כאילו הקוד שבור (8 ‏שורות אדומות, ‏ובהן `POST חתום → 401`). ‏עם `"$PWD/.env"` → `Using secrets defined in .env`, 14 ‏משתנים. **‏אותו שורש כמו עובדה 11** | ‏כלב, ‏בדיקת-שלב אחרי קומיט 4: ‏שתי הרמות של אותו Worker, ‏עם נתיב יחסי ‏ועם מוחלט, ‏והשוואת בלוק ה-bindings בלוג |
| 22 | **‏רישום ה-dev registry ‏נמחק כשסשן `wrangler dev` ‏נסגר — ‏גם אם סשן אחר באותו שם עדיין חי.** ‏התוצאה: `Pages → Worker` ‏מחזיר 503 ‏בזמן ששני התהליכים "‏נראים חיים" | ‏כלב: 8 ‏דגימות ב-64 ‏שניות → `NO REGISTRATION`, ‏בזמן ששני `wrangler dev` ‏בשם `sms-inbox-ingest` ‏האזינו (8801, 8802). ‏אחרי הרמה מחדש — 5/5 ‏הצלחות |
| 20 | ‏בקוד הקיים, `verifyWebhook` **‏מאשר** ‏בקשה **‏בלי** ‏כותרת `Signature` — ‏הבדיקה עטופה ב-`if (result && signature)`. ‏זו התנהגות קיימת, ‏לא באג שנפתח כאן | `src/lib/server/providers/zadarma.ts` — ‏עוגן: `if (result && signature) {` |

> **‏מה שאינו בטבלה ואינו נטען**: ‏שום דבר על **‏ייצור**. ‏הפריסה, ‏ה-routes ‏הציבוריים
> ‏של ה-Worker, ‏סודות ב-Cloudflare ‏והחלפת כתובת ה-webhook — ‏כולם מחוץ ל-DoD (§8ד
> ‏של פקודת-המשימה). ‏כל מה שנמדד כאן נמדד **‏מקומית**.

---

## §0ב — ‏מלכודות שכבר נשרפו בפרויקט הזה

1. **`GATE_PORT`, ‏לא `PORT`.** `$PORT` ‏בסביבה = 4221 ‏ומצביע לשרת זר.
2. **‏שורה שאינה יכולה להיכשל היא שורה שלא נכתבה.** ‏בבניית `gate-ingest.sh` ‏עצמו
   ‏שורת «‏גוף פגום → ‏לא 500» ‏**‏עברה בריק** ‏כי `curl` ‏החזיר `000` ‏משרת שאינו קיים.
   **‏כל שורה שאתה מוסיף חייבת להיות מסוגלת להיכשל גם כשהרכיב הנבדק חסר לגמרי.**
3. **`grep -c … || echo 0`** ‏מחזיר `"0\n0"` ‏בדיוק במצב-ההצלחה. ‏ובמשפחה:
   `grep -rl … | wc -l` ‏על תיקייה **‏שאינה קיימת** ‏מחזיר `0` ⇒ **‏עובר בריק**.
   ‏לכן כל בדיקת-grep בשער חייבת שומר `[ -d <dir> ] || echo MISSING`.
4. **`wrangler d1 migrations apply` ‏מדלג אחרי `DROP TABLE`** — ‏הפנקס אינו מתאפס.
   ‏לשחזור ידני: `d1 execute --file=migrations/0001_create_messages.sql`.
5. **`chk` ‏נכשל על `ERR`** ‏בכל צד. ‏אל תחזיר השוואה שיכולה לעבור על שגיאה.
6. **`.wrangler/state` ‏הוא פר-worktree ‏ומתחיל ריק** (§0 ‏צעד 3).
7. **‏אין `--remote`.** ‏אף פקודת wrangler בסלייס הזה אינה נוגעת בייצור.

## §0ג — ‏הבסיס אדום, ‏וזה מה שאמור להיות אדום

```
--- 1. ה-Worker קיים ומוגדר ---            ✗ ✗ ✗
--- 2. scheduled() קיים ומושך ---           ✗
--- 3. ה-webhook ב-Worker מאמת ושומר ---    ✗ ✗ ✗ ✗
--- 4. cron ניתן להפעלה מקומית ---          ✗
--- 5. Pages קורא ל-Worker ---              ✗
--- 6. אין רגרסיה ב-API ---                 ✓ ✓      ← ‏חייבות להישאר ירוקות
GATE: FAIL
```

‏אחרי **‏קומיט 0** ‏השער יגדל ל-**27 ‏שורות**, ‏והבסיס יהיה **21 ‏אדומות מול 6 ‏ירוקות**
— **‏נמדד**, ‏לא הוערך (‏ראה את טבלת-ההגנה בקומיט 0). ‏שלוש מששת הירוקות הן
‏שורות **‏אי-רגרסיה** ‏שאמורות להיות ירוקות תמיד; ‏זו נקודת-ההתחלה הנכונה.

---

## §1 — ‏מטרה

‏פריסה שבורה של הממשק תפסיק להפיל את **‏קליטת** ‏ה-SMS. ‏אחרי הסלייס, ‏קליטת
‏זדרמה ‏ומשיכת ימות חיות ב-Worker נפרד (`workers/ingest/`) ‏שהוא **‏הבעלים היחיד**
‏של אישורי הספקים; ‏הממשק ‏וה-API ‏לסוכנים ממשיכים לרוץ ב-Pages ‏וקוראים מ-D1,
‏ולרענון חי הם פונים ל-Worker דרך **Service Binding** ‏פנימי. ‏אם ה-Worker נופל —
‏הממשק **‏ממשיך להציג**; ‏רק הרענון החי נעצר. ‏עד שהמשתמשת תחליף את כתובת
‏ה-webhook בממשק זדרמה, **‏שני המסלולים עובדים במקביל**: ‏מסירה שמגיעה ל-Pages
‏מועברת פנימה ל-Worker ‏ונשמרת — ‏אף הודעה אינה נופלת בין הכיסאות.

---

## §2 — Scope

| ‏פיצ'ר | ‏כן/‏לא | ‏לאן |
|---|---|---|
| `workers/ingest/` — `fetch()` + `scheduled()` | ✅ | ‏כאן |
| ‏חילוץ הקליטה למודולים חסרי-`$env` (`src/lib/ingest/`) | ✅ | ‏כאן |
| Service Binding ‏מ-Pages ל-Worker | ✅ | ‏כאן |
| ‏תאימות-אחורה: ‏הראוט ב-Pages ‏מעביר ל-Worker | ✅ | ‏כאן (‏פקודת-המשימה §3.3) |
| ‏הפסקת קריאת אישורי-ספקים ב-Pages | ✅ | ‏כאן |
| `limit` ‏של ימות: 100 → 500 | ✅ | ‏כאן, ‏קומיט 5 |
| ‏שינוי סכימת D1 / ‏מיגרציה | ❌ | ‏מחוץ ל-scope (‏פקודת-המשימה §2) |
| ‏שינוי ה-API ‏לסוכנים (`/api/messages`, `/api/sync`, `/api/numbers`) | ❌ | ‏חוזה קפוא — ‏רק המימוש מתחלף |
| ‏עימוד ‏במשיכת ימות | ❌ | ‏אין ב-API (‏פקודת-המשימה §8א) |
| ‏פריסה לייצור · routes ‏ציבוריים · ‏סודות ב-Cloudflare | ❌ | **‏פעולת משתמשת** |
| ‏החלפת כתובת ה-webhook בממשק זדרמה | ❌ | **‏פעולת משתמשת** (§7 ‏של פקודת-המשימה) |
| ‏רוטציית מפתחות | ❌ | ‏מחוץ ל-scope |
| ‏מפתח-הדדופ (‏שלישייה מול חמישייה) | ❌ | ‏הוסלם, ‏החלטה נפרדת |
| `MockDB`/`MockKV` | ❌ | ‏אינם מכוסים (§8ד) |

---

## §3 — ‏ארכיטקטורה

```
                ‏היום                                    ‏אחרי הסלייס

  ‏זדרמה ──POST──► Pages ──► D1              ‏זדרמה ──POST──► Worker "sms-inbox-ingest"
                    │                                    │        │  ‏webhook + scheduled(*/5)
  ‏ימות  ◄──pull─── Pages ──► D1                          │        └──pull──► ‏ימות
                    │                                    ▼
                  ‏ממשק                                  D1  ◄─────┐
                                                         ▲        │
                            ‏זדרמה (‏עד ההחלפה) ─POST─► Pages ──────┘  ‏קורא בלבד
                                                         │  └─ INGEST.fetch() ─► Worker
                                                       ‏ממשק + API ‏לסוכנים

  ‏אישורי הספקים:  ‏שתי פריסות            ‏אישורי הספקים:  **‏רק ב-Worker**
```

### ‏מפת הקבצים

```
workers/ingest/
├── wrangler.jsonc          ← ‏חדש: name=sms-inbox-ingest · triggers.crons · d1_databases
├── tsconfig.json           ← ‏חדש: typecheck עצמאי ל-Worker
└── src/index.ts            ← ‏חדש: fetch() + scheduled()

src/lib/ingest/             ← ‏חדש. **‏בלי `$env`, ‏בלי `$app`** — ‏נבנה גם ע"י wrangler ‏וגם ע"י vite
├── types.ts                ← IngestConfig · IngestStore · PullResult · ProviderError
├── zadarma.ts              ← ‏אימות · ‏פרסור · echo · ‏מספרים ‏— ‏הועברו מ-providers/zadarma.ts
├── yemot.ts                ← ‏משיכה — ‏הועברה מ-providers/yemot.ts
└── pull.ts                 ← pullAll() · listNumbers()

src/lib/server/ingest/index.ts   ← ‏חדש (‏צד Pages): initIngest/getIngest + ‏לקוח ה-binding
src/lib/server/sms-service.ts    ← pullProviders/getAvailablePhoneNumbers ‏עוברים דרך ה-binding
src/routes/api/webhook/[provider]/+server.ts ← ‏הופך ל**‏פרוקסי** ‏שקוף
src/hooks.server.ts              ← + initIngest(event.platform)
wrangler.jsonc                   ← + services: [{ binding: INGEST, service: sms-inbox-ingest }]
src/app.d.ts                     ← + Platform.env.INGEST
dev/gate-ingest.sh               ← ‏הקשחה + ‏שורות חדשות (‏קומיט 0)
dev/gate-dedup.sh                ← §5 ‏מותאם לארכיטקטורה החדשה (‏קומיט 4)
```

> **‏למה `src/lib/ingest/` ‏ולא `workers/ingest/src/lib/`**: ‏שני הצדדים חייבים לבנות
> ‏את אותו קוד. wrangler בונה יבוא יחסי מ-`workers/ingest/src/index.ts` ‏אל `src/`
> ‏ללא הגדרות (‏עובדה 12), ‏ו-vite ממילא בונה את `src/`. ‏העתקה = ‏שני מקורות-אמת.

---

## §4 — ‏קומיטים ‏בסדר

> **‏כלל-על**: ‏אחרי כל קומיט, ‏השורות ‏הירוקות **‏אינן חוזרות לאדום**. ‏במיוחד
> ‏שתי שורות §6 (`/api/messages`) — ‏הן שמירת-הרגרסיה.

### ‏קומיט 0 — ‏הקשחת השער + ‏השורות החדשות (approach: manual · ‏השער הוא הארטיפקט)

**‏קבצים שמשתנים**: `dev/gate-ingest.sh`

**‏הקשחה** (‏לקח מ-utc r5 — ‏השער ‏של הסלייס הזה נכתב אחריו ‏ולא קיבל אותו):

```bash
PORT="${GATE_PORT:?חובה להגדיר GATE_PORT (5173 הוא השרת של המשתמשת). ראה §0 בבריף}"
WPORT="${GATE_WORKER_PORT:?חובה להגדיר GATE_WORKER_PORT. ראה §0 בבריף}"
```

‏ותנאי-מוקדם **‏לפני כל מדידה** — ‏זהה במבנה לזה שב-`dev/gate-utc.sh` (‏העתק משם):

```bash
srv(){ ME="$(pwd -P)"
  for pid in $(ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u); do
    [ "$(readlink -f "/proc/$pid/cwd" 2>/dev/null)" = "$ME" ] && { echo MINE; return; }
  done
  ss -ltnH "sport = :$1" 2>/dev/null | grep -q . && echo FOREIGN || echo NONE; }
for spec in "Pages:$PORT" "Worker:$WPORT"; do
  S=$(srv "${spec#*:}")
  [ "$S" = MINE ] || { echo "GATE: ABORT — ${spec%%:*} על פורט ${spec#*:}: $S (צפוי MINE)."; \
    echo "  NONE → הרם אותו מתוך $(pwd -P) לפי §0 בבריף. FOREIGN → בחר פורט אחר. ⛔ אל תהרוג תהליך זר."; exit 1; }
done
```

> 🔴 **‏למה זה לא "‏נחמד שיהיה"**: ‏בלי זה, ‏שער שרץ בלי `GATE_PORT` ‏שולח
> `POST /api/sync` ‏ו-webhook ‏אל **5173 — ‏השרת של המשתמשת** ‏ואל ה-D1 ‏של
> ‏הצ'קאאוט הראשי. ‏זה קרה בפועל פעמיים בפרויקט הזה.

**‏ניקוי-דרך**: ‏החלף את `… || echo ERR` ‏על שורות ה-curl ב-`… || true` ‏או השאר —
‏אבל **‏אל תשנה את הסמנטיקה**: `000ERR` ‏נכשל היום כראוי (‏נמדד, ‏עובדה 17). ‏זה נקי-עיניים בלבד.

**‏השורות החדשות** — ‏מוסיפים אותן **‏עכשיו, ‏אדומות**.

> 🔴 **‏למה כותרת-תגובה ‏ולא רק "‏השורה הגיעה ל-D1".** ‏אביגיל r1 ‏מדדה: ‏חמש שורות
> ‏שנוסחו כאן קודם **‏עברו ירוקות על הבסיס** — ‏כי הראוט הקיים ב-Pages כבר עושה
> ‏היום את כל הרצף (‏אימות → ‏פרסור → ‏כתיבה ל-D1), ‏בלי Worker ‏ובלי binding.
> ‏לכן: **‏ה-Worker חותם כל תגובה שיוצאת ממנו בכותרת `X-Ingest-Worker: sms-inbox-ingest`,
> ‏והפרוקסי ב-Pages מעביר אותה הלאה.** ‏זו הראיה היחידה בשער שאי אפשר לזייף
> ‏בטיפול-מקומי — ‏והיא נמדדה אדומה על הבסיס (`200/-`).

```bash
# ‏מחזיר "<status>/<X-Ingest-Worker או '->" מקריאה **אחת** — ‏גם התוצאה וגם המקור
HF=/tmp/gate-ingest-h.$$
wsrc(){ local c h; c=$(curl -s -D"$HF" -o /dev/null -w '%{http_code}' -m 30 "$@" 2>/dev/null || echo 000)
        h=$(tr -d '\r' < "$HF" 2>/dev/null | sed -n 's/^[Xx]-[Ii]ngest-[Ww]orker: //p' | head -1)
        printf '%s/%s' "$c" "${h:--}"; }

echo "--- 5. Pages → Worker (Service Binding) ותאימות-אחורה ---"
# ‏(‏שורת ה-services הקיימת נשארת ‏ראשונה)
T2="ingest-compat-$$"
R2="{\"text\":\"$T2\",\"caller_id\":\"972501111112\",\"caller_did\":\"972559661922\"}"
chk "POST חתום ל-Pages → 200, והתשובה מה-Worker" "$(wsrc -H "Signature: $(sig "$R2")" -F "event=SMS" -F "result=$R2" "$BASE/api/webhook/zadarma")" "200/sms-inbox-ingest"
sleep 2
chk "…וההודעה נכתבה ל-D1 שלי"                    "$(q "SELECT count(*) n FROM messages WHERE message='$T2'")" 1
chk "חתימה שגויה דרך Pages → 401 מה-Worker"      "$(wsrc -H "Signature: bogus" -F "event=SMS" -F "result=$R2" "$BASE/api/webhook/zadarma")" "401/sms-inbox-ingest"
chk "גוף פגום דרך Pages → 400 מה-Worker"          "$(wsrc -X POST -H 'Content-Type: application/json' -d '{}' "$BASE/api/webhook/zadarma")" "400/sms-inbox-ingest"
chk "zd_echo דרך Pages → 200 מה-Worker"           "$(wsrc "$BASE/api/webhook/zadarma?zd_echo=ping-$$")" "200/sms-inbox-ingest"
chk "…והגוף הוא ההד עצמו"                        "$(curl -s -m 20 "$BASE/api/webhook/zadarma?zd_echo=ping-$$" 2>/dev/null || echo ERR)" "ping-$$"

echo "--- 7. אישורי הספקים אינם נקראים ב-Pages ---"
ing(){ [ -d src/lib/ingest ] || { echo MISSING; return; }; grep -rlE "$1" src/lib/ingest 2>/dev/null | wc -l; }
chk "אין קריאת סוד-ספק ב-routes/server"           "$(grep -rlE 'ZADARMA_(SECRET|KEY)|YEMOT_API_KEY|API_PASSWORD' src/routes src/lib/server 2>/dev/null | wc -l)" 0
chk "src/lib/ingest קיים ואינו מייבא \$env/\$app"  "$(ing "from '\\\$env|from '\\\$app")" 0
# 🔴 ‏הדפוס הרחב ‏ולא "server/providers" ‏לבדו: ‏שניים משלושת אתרי-השימוש הם **‏יחסיים**
# (`sms-service.ts:5-6`) ‏ואינם מכילים את המחרוזת. ‏נמדד ע"י אביגיל r1, ‏ממצא 3.
chk "אין שאריות של providers/ (כולל יבוא יחסי)"   "$(grep -rlE "server/providers|from '\./providers|from '\.\./providers" src/ 2>/dev/null | wc -l)" 0
chk "תיקיית providers/ נמחקה"                      "$([ -d src/lib/server/providers ] && echo EXISTS || echo gone)" gone

echo "--- 8. אנדפוינטים פנימיים ב-Worker ---"
# ‏בלי `|| echo …`: `curl -w '%{http_code}'` ‏מדפיס `000` ‏גם בכישלון, ‏והנפילה-אחורה
# ‏רק משרשרת `000000`. ‏שרת מת ⇒ `000` ⇒ ‏אדום. ‏נמדד.
chk "/internal/sync בלי מפתח → 401"    "$(curl -s -o /dev/null -w '%{http_code}' -m 20 -X POST "$W/internal/sync" 2>/dev/null)" 401
chk "/internal/numbers עם מפתח → 200"  "$(curl -s -o /dev/null -w '%{http_code}' -m 60 -H "Authorization: Bearer $KEY" "$W/internal/numbers" 2>/dev/null)" 200
chk "…ומחזיר לפחות מספר אחד"           "$(curl -s -m 60 -H "Authorization: Bearer $KEY" "$W/internal/numbers" 2>/dev/null | python3 -c 'import sys,json;print("yes" if json.load(sys.stdin).get("numbers") else "no")' 2>/dev/null || echo ERR)" yes

echo "--- 9. המשיכה עדיין מביאה שורות (אי-רגרסיה) ---"
# 🔴 ‏מוחקים **‏חמש** ‏שורות ימות ‏ובודקים שהמשיכה מחזירה אותן. ‏ספירה מוחלטת (`>=50`)
# ‏אינה מסוגלת להיכשל: §0 ‏צעד 3 ‏מעתיק D1 ‏שכבר בו 54 (‏אביגיל r1, ‏ממצא 2).
# ‏חמש **‏האחרונות** ‏במכוון — ‏שורת-העוגן של `gate-utc.sh` (16/08) ‏אינה ביניהן.
npx wrangler d1 execute sms-inbox-db --local --command="DELETE FROM messages WHERE id IN (SELECT id FROM messages WHERE provider='yemot' ORDER BY receive_date DESC LIMIT 5)" >/dev/null 2>&1
B9=$(q "SELECT count(*) n FROM messages WHERE provider='yemot'")
S9=$(curl -s -m 90 -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync" 2>/dev/null)
chk "/api/sync: inserted מספרי ו-errors ריק" "$(echo "$S9" | python3 -c 'import sys,json;d=json.load(sys.stdin);print("ok" if isinstance(d.get("inserted"),int) and d.get("errors")==[] else "BAD")' 2>/dev/null || echo ERR)" ok
sleep 2
chk "חמש השורות שנמחקו חזרו מהמשיכה"          "$(gt "$(q "SELECT count(*) n FROM messages WHERE provider='yemot'")" "$B9")" yes
rm -f "$HF"
```

> `gt()` ‏קיים כבר ב-`gate-dedup.sh` (‏השוואת-מספרים שנכשלת על `ERR`) — ‏העתק אותו.
>
> ⚠️ **‏מעכשיו `gate-ingest.sh` ‏הוא שער ‏מוחק** (‏חמש שורות ימות, ‏שהסנכרון שבו עצמו
> ‏מחזיר). ‏אם הסנכרון נכשל — ‏השורות **‏לא** ‏יחזרו לבד. ‏שחזור: `POST /api/sync`
> ‏מוצלח, ‏או `rm -rf .wrangler/state && cp -r ../../.wrangler/state .wrangler/state`.

**‏מה כל שורה חדשה מסוגלת לתפוס — ‏ומה לא.** ‏הטבלה הזאת נמדדה על הבסיס `dd51418`
(vite dev ‏על 5281, ‏בלי Worker, ‏בלי `services`), ‏ולא הוסקה:

| ‏שורה חדשה | ‏על הבסיס | ‏מה מפיל אותה |
|---|---|---|
| `services` ‏בקונפיג | ✗ `no` | ‏שדה חסר |
| POST + ‏כותרת | ✗ `200/-` | ‏אין binding · Worker זר · ‏פרוקסי שלא מעביר את הכותרת · ‏טיפול-מקומי |
| ‏נכתבה ל-D1 | ✓ **‏ירוקה בבסיס** | ‏שורת-**‏התמדה**, ‏לא שורת-מקור. ‏כוחה בזוג עם הקודמת ‏ועם §7: `--persist-to` ‏שגוי · Worker זר · ‏פרוקסי שאיבד את הגוף |
| ‏חתימה שגויה | ✗ `401/-` | ‏פרוקסי שלא מעביר `Signature` · ‏Worker שלא מאמת |
| ‏גוף פגום | ✗ `400/-` | `000` (‏שרת מת) · `200` (‏בליעה) · `500` (‏אסור) · ‏כותרת חסרה |
| zd_echo ×2 | ✗ `200/-` · ✓ ‏גוף | ‏פרוקסי שלא מעביר GET ‏ואת ה-query |
| ‏סוד-ספק ב-Pages | ✗ `2` | ‏שני הקבצים ב-`providers/` ‏עדיין קוראים אותם |
| `src/lib/ingest` | ✗ `MISSING` | ‏תיקייה חסרה (`MISSING`, ‏לא `0` ‏שקרי) |
| ‏שאריות `providers/` | ✗ `2` | ‏שני יבואים **‏יחסיים** ‏שהדפוס הצר החמיץ |
| ‏תיקיית `providers/` | ✗ `EXISTS` | ‏לא נמחקה |
| `/internal/*` ×3 | ✗ `000`/`ERR` | ‏אין Worker · ‏אין אימות · ‏אין מספרים |
| `/api/sync` errors | ✓ **‏ירוקה בבסיס** | ‏שורת-**‏אי-רגרסיה**: binding שבור ⇒ `errors` ‏אינו ריק ⇒ ‏אדום |
| 5 ‏שורות חזרו | ✓ **‏ירוקה בבסיס** | ‏שורת-**‏אי-רגרסיה**: ‏משיכה שבורה ⇒ `no` |

> **‏ההודאה המפורשת**: ‏שלוש מהשורות החדשות ‏ירוקות כבר בבסיס. ‏הן **‏אי-רגרסיה
> ‏והתמדה**, ‏לא הוכחת-הגירה. ‏הוכחת-ההגירה היא ‏שילוב של ‏שורת-הכותרת (§5),
> ‏ארבע שורות §7 ‏ושלוש שורות §8. ‏מי שקורא "‏ירוק" ‏בשורה בודדת כראיה שה-binding
> ‏עובד — ‏טועה, ‏וזה בדיוק מה שאביגיל r1 ‏תפסה.

**Verification** (‏נמדד, ‏לא הוערך):
```bash
./dev/gate-ingest.sh    # GATE: FAIL — 27 שורות: 21 ✗ מול 6 ✓
```
‏פירוק: 12 ‏השורות הקיימות (10✗/2✓) + **15** ‏חדשות (11✗/4✓). ‏שורת `services`
‏כבר קיימת בשער ‏ונספרת ‏בקיימות — ‏לכן 27 ‏ולא 28 (‏כלב, ‏בדיקת-שלב, ‏ממצא 5).
‏ובנוסף: ‏הרצה **‏בלי** `GATE_PORT` → `exit 1` ‏מיידי; ‏הרצה על פורט בלי שרת → `GATE: ABORT`.

### ‏קומיט 1 — ‏חילוץ `src/lib/ingest/` (approach: tdd · **‏בלי שינוי התנהגות**)

> ‏פקודת-המשימה §9.1: «‏חילוץ המודול המשותף (‏בלי שינוי התנהגות) — ‏שער ירוק לפני
> ‏ואחרי». ‏אחרי הקומיט הזה ‏השער ‏נראה **‏בדיוק** ‏כמו בבסיס (~19 ✗, 2 ✓).

**‏חוק-הברזל של התיקייה הזאת** — ‏היא נבנית ‏גם ע"י wrangler ‏וגם ע"י vite:

- ❌ **‏אין** `$env/dynamic/private`, `$app/environment`, `@sveltejs/kit`.
- ❌ **‏אין** ‏יבוא-ריצה ‏דרך `$lib/…` — wrangler אינו יודע לפתור אותו.
  ‏יבוא-ריצה = **‏יחסי** (`../utils/phone.ts`, `../pure/datetime.ts`, `../server/logger.ts`).
- ✅ ‏טיפוסים בלבד מותרים כ-`import type { X } from '$lib/types';` — ‏הצורה הזאת
  ‏נמחקת בקומפילציה (‏עובדה 12). **‏לא** `import { type X }`.
- ✅ ‏מותר `node:crypto` ‏ו-pino (‏שניהם נמדדו ב-workerd, ‏עובדה 12).

**‏קבצים חדשים**:

```ts
// src/lib/ingest/types.ts
import type { Message } from '$lib/types';

/** ‏כל מה שהקליטה צריכה מהסביבה. ‏מועבר כפרמטר — ‏המודולים כאן לא קוראים env ‏בעצמם. */
export interface IngestConfig {
	zadarmaKey?: string;
	zadarmaSecret?: string;
	zadarmaAllowedIps?: string;
	yemotApiUrl?: string;
	yemotApiKey?: string;
	yemotUsername?: string;
	yemotPassword?: string;
	yemotLimit?: number;
}

/** ‏מה שמסלול-הכתיבה צריך. `D1MessageStore` ‏מקיים אותו **‏כמות שהוא**. */
export interface IngestStore {
	insertMessage(message: Message, provider: string): Promise<void>;
	insertMessages(messages: Message[], provider: string): Promise<number>;
}

export interface ProviderError { provider: string; message: string }
export interface PullResult { inserted: number; errors: ProviderError[] }
```

```ts
// src/lib/ingest/zadarma.ts
import type { Message } from '$lib/types';
import type { IngestConfig } from './types.ts';

export const ZADARMA_DEFAULT_ALLOWED_IPS =
	'185.45.152.40,185.45.152.41,185.45.152.42,185.45.152.43';

/** `zd_echo` — ‏אימות-אנדפוינט של זדרמה. ‏מחזיר תשובה, ‏או `null` ‏אם אין echo. */
export function zadarmaEcho(form: FormData): Response | null;

/** ‏IP + ‏חתימת HMAC-SHA1 ‏על שדה `result`. ‏סינכרונית — ‏אין בה IO. */
export function verifyZadarma(
	cfg: IngestConfig,
	args: {
		signature: string | null;
		result: string | null;
		clientIp: string | null;
		forwardedFor: string | null;   // ‏הכותרת הגולמית `X-Forwarded-For`
	}
): boolean;

export function parseZadarma(form: FormData, debugRaw?: boolean): Message | null;

/** ‏מספרי ה-DID ‏של זדרמה. ‏שגיאה ⇒ ‏לוג + `[]` (‏כמו היום). */
export async function fetchZadarmaNumbers(cfg: IngestConfig): Promise<string[]>;
```

> 🔴 **‏שמור על ההתנהגות הקיימת ‏מילה במילה**, ‏כולל מה שנראה כמו באג:
> - ‏בקשה **‏בלי** ‏כותרת `Signature` **‏מתקבלת** (‏עובדה 20) — ‏רק IP ‏נבדק.
>   ‏להדק את זה כאן פירושו: ‏אם זדרמה אי-פעם שולחת בלי חתימה, ‏נתחיל **‏למחוק
>   ‏הודעות אמיתיות**. ‏זו החלטה נפרדת עם ראיות (§9 ש"פ 2). **‏אל תהדק.**
> - `parseZadarma` ‏מחזירה `null` (‏ולא זורקת) ‏על `event≠SMS`, `result` ‏חסר,
>   JSON ‏פגום, ‏או `caller_id` ‏חסר — ‏עם אותם לוגים.
> - `receive_date` ‏ממשיך להיות `new Date().toISOString()`.
> - 🔴 **‏קדימות ה-IP ‏נשמרת כפי שהיא בקוד**, ‏ולא הפוך:
>   `effectiveIp = forwardedFor?.split(',')[0]?.trim() || clientIp`.
>   ‏עוגן: `src/lib/server/providers/zadarma.ts` — `const effectiveIP = forwardedFor || clientIP;`.
>   ‏אביגיל r1 (‏ממצא 6) ‏תפסה שהניסוח הקודם כאן היפך את הסדר ‏וקרא לזה "‏שורה בשורה".
>   ‏זהו אזור **‏אימות** — ‏היפוך שקט בו הוא בדיוק מה שאסור.
> - ‏אם `ZADARMA_SECRET` ‏אינו מוגדר, ‏בדיקת-החתימה **‏מדולגת כולה** (‏אותו `if` ‏קיים).
> - ‏פרובי-המדידה `ZADARMA_PROBE_SIG` ‏ו-`ZADARMA_PROBE_PAYLOAD` ‏עוברים לכאן,
>   ‏מאחורי ‏אותו דגל, ‏כפרמטר `debugRaw` (‏לא `env`).

```ts
// src/lib/ingest/yemot.ts
import type { Message } from '$lib/types';
import type { IngestConfig } from './types.ts';

/** ‏קומיט 1 ‏משמר את הערך הקיים. ‏קומיט 5 ‏מעלה ל-500. */
export const YEMOT_DEFAULT_LIMIT = 100;

/** ‏משיכה + ‏המרת `receive_date` ‏ל-UTC (`toUtcIso`) + ‏אזהרת `YEMOT_DATE_UNPARSED`. */
export async function fetchYemotMessages(cfg: IngestConfig): Promise<Message[]>;
```

```ts
// src/lib/ingest/pull.ts
import type { IngestConfig, IngestStore, PullResult } from './types.ts';

/** ‏משיכה מכל הספקים ‏ושמירה. ‏שגיאת ספק אינה מפילה את השאר — ‏היא מוחזרת. */
export async function pullAll(cfg: IngestConfig, store: IngestStore): Promise<PullResult>;

/** ‏מספר-הבית + ‏מספרי זדרמה, ‏מנורמלים ב-`formatPhone`, ‏בלי כפילויות. */
export async function listNumbers(
	cfg: IngestConfig
): Promise<{ phoneNumber?: string; numbers: string[] }>;
```

> **`pullAll` ‏מושכת מימות בלבד.** ‏זדרמה רשומה היום ב-`getProviders()`, ‏אבל
> `fetchMessages()` ‏שלה מחזירה `[]` ‏ולכן `inserted` ‏זהה ‏והלוג `סנכרון הודעות`
> (‏שנפלט רק כש-`messages.length > 0`) ‏זהה. ⇒ **‏אין שינוי התנהגות.** ‏ההערה
> ‏ב-`src/lib/server/db/dedup.ts` ‏שמדברת על זדרמה ב-`getProviders()` ‏מתעדכנת בקומיט 5.
>
> **`listNumbers` ‏משכפלת את `getAvailablePhoneNumbers()` ‏בדיוק**, ‏כולל `formatPhone`
> ‏על שני המקורות ‏ובדיקת-הכפילות. `phoneNumber` ‏הוא `yemotUsername` **‏הגולמי**
> (‏זה מה ש-`getPhoneNumber()` ‏מחזיר היום), ‏ולא המנורמל.

**‏קבצים שמשתנים** — ‏מתכווצים ל**‏מתאמים דקים** ‏שקוראים `$env` ‏ומאצילים:

- `src/lib/server/providers/zadarma.ts` — `ZadarmaProvider` ‏נשארת, ‏שיטותיה קוראות
  ל-`src/lib/ingest/zadarma.ts`. `fetchDirectNumbers` ‏מאציל ל-`fetchZadarmaNumbers`.
- `src/lib/server/providers/yemot.ts` — ‏אותו דבר מול `fetchYemotMessages`.
- `src/lib/server/sms-service.ts` — `ProviderError`/`PullResult` ‏עוברים ל-`ingest/types.ts`
  ‏ו**‏מיוצאים-מחדש** ‏מכאן (`export type { … } from '$lib/ingest/types'`), ‏כי
  `src/lib/server/sync.ts` ‏מייבא `ProviderError` ‏מכאן.

**‏טסטים** (`node --test`, ‏מצטרפים ל-101 ‏הקיימים):

- `src/lib/ingest/zadarma.test.ts` — ‏חתימה תקינה ✓ · ‏חתימה שגויה ✗ · **‏חתימה חסרה ✓
  (‏נעילת ההתנהגות הקיימת!)** · IP ‏מחוץ לרשימה ✗ · ‏רשימה ריקה ⇒ ‏ברירת-המחדל ·
  `event≠SMS` → null · `result` ‏פגום → null · ‏חסר `caller_id` → null · ‏פרסור תקין.
- `src/lib/ingest/pull.test.ts` — `pullAll` ‏עם ספק שזורק ⇒ `errors` ‏באורך 1
  ‏ו-`inserted` ‏מהאחרים · `listNumbers` ‏בלי כפילויות.
  (‏ה-store ‏וה-fetch ‏מוזרקים — ‏אין רשת בטסטים.)

**Verification**:
```bash
npm run check          # 0 errors, 0 warnings
npm run test:unit      # ‏כל הקיימים + ‏החדשים, 0 fail
./dev/gate-ingest.sh   # ‏זהה לבסיס: ~19 ✗, ‏ו**‏שתי** ‏שורות §6 ‏ירוקות
```

---

### ‏קומיט 2 — ‏ה-Worker: ‏שלד, `scheduled()`, ‏ואנדפוינטים פנימיים (approach: integration)

**‏קבצים חדשים**:

```jsonc
// workers/ingest/wrangler.jsonc
{
	"$schema": "../../node_modules/wrangler/config-schema.json",
	"name": "sms-inbox-ingest",
	"main": "src/index.ts",
	"compatibility_date": "2026-03-13",
	"compatibility_flags": ["nodejs_compat"],
	"triggers": { "crons": ["*/5 * * * *"] },
	"d1_databases": [
		{ "binding": "SMS_DB", "database_name": "sms-inbox-db",
		  "database_id": "70d22052-5cff-482d-8d61-c838d8099dc0" }
	]
}
```

> `compatibility_date` **‏זהה ל-Pages**. wrangler 4.72 ‏יתריע שהריצה המקומית
> ‏תומכת עד `2026-03-10` ‏ותיפול אחורה — ‏זו אזהרה שפירה, ‏נמדדה, ‏ואינה כישלון.
> **‏אין `kv_namespaces`**: ‏החנק נשאר בצד Pages (§9 ש"פ 3).

```jsonc
// workers/ingest/tsconfig.json — typecheck עצמאי (svelte-check אינו מכסה את התיקייה)
{
	"compilerOptions": {
		"target": "ES2022", "module": "ESNext", "moduleResolution": "bundler",
		"lib": ["ES2022"], "types": ["@cloudflare/workers-types"],
		"strict": true, "noEmit": true, "allowImportingTsExtensions": true,
		"skipLibCheck": true, "baseUrl": "../..",
		"paths": { "$lib/*": ["src/lib/*"] }
	},
	"include": ["src/**/*.ts", "../../src/lib/ingest/**/*.ts"]
}
```

```ts
// workers/ingest/src/index.ts
export interface Env {
	SMS_DB: D1Database;
	API_KEY?: string;
	ZADARMA_KEY?: string; ZADARMA_SECRET?: string; ZADARMA_ALLOWED_IPS?: string;
	API_URL?: string; YEMOT_API_KEY?: string; API_USERNAME?: string; API_PASSWORD?: string;
	DEBUG_WEBHOOK_RAW?: string; DEBUG_RETRY_PROBE?: string;
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response>,
	async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void>
};
```

**‏מסלולים בקומיט הזה**:

| ‏מסלול | ‏התנהגות |
|---|---|
| `POST /internal/sync` | `checkApiKey` (‏מ-`$lib/pure/apiKey` — ‏יבוא **‏יחסי**) → `pullAll` → `json({inserted, errors})`. ‏בלי מפתח → **401**; ‏מפתח לא מוגדר בשרת → **503** |
| `GET /internal/numbers` | ‏אותו אימות → `listNumbers` → `json({phoneNumber, numbers})` |
| ‏כל השאר | 404 (‏ה-webhook מגיע בקומיט 3) |

🔴 **‏כל תגובה שיוצאת מה-Worker — ‏כולל 401, 400, 404 ‏ו-500 — ‏נושאת
`X-Ingest-Worker: sms-inbox-ingest`.** ‏זו הראיה היחידה שהשער יכול לבדוק
‏ושאי אפשר לספק בטיפול-מקומי ב-Pages (‏אביגיל r1, ‏ממצא 1). ‏מומלץ עוטף יחיד
(`withSource(response)`) ‏כדי שלא תישכח בענף.

`scheduled()` = `await pullAll(configFrom(env), new D1MessageStore(env.SMS_DB))`,
‏עם לוג של `{inserted, errors}`. **‏אינו בולע חריגות** — ‏חריגה ב-cron היא
‏אי-נוחות, ‏לא אובדן, ‏והשקיפות שווה יותר (‏וזה מה שנותן לשורת `/__scheduled`
‏את היכולת להיכשל — ‏עובדה 13).

> ⚠️ `configFrom(env)` ‏הוא **‏המקום היחיד** ‏ב-Worker שנוגע ב-`env` ‏של הספקים.

**Verification**:
```bash
npx tsc -p workers/ingest/tsconfig.json --noEmit         # 0
# ‏הרם את ה-Worker לפי §0 ‏ואז:
./dev/gate-ingest.sh    # ‏סעיפים 1, 2, 4, 8 ‏נהיים ירוקים · 3, 5, 7, 9 ‏עדיין אדומים
curl -s "http://localhost:$GATE_WORKER_PORT/__scheduled"  # → Ran scheduled event
```

---

### ‏קומיט 3 — ‏ה-webhook ב-Worker (approach: integration)

**‏קבצים שמשתנים**: `workers/ingest/src/index.ts`

| ‏מסלול | ‏התנהגות |
|---|---|
| `GET /api/webhook/:provider` | `zd_echo` ‏בשאילתה → ‏הד; ‏אחרת `OK`; ‏ספק לא מוכר → 404 |
| `POST /api/webhook/:provider` | ‏זהה לראוט הקיים ב-Pages, ‏שורה בשורה: RAW ‏מאחורי דגל → RETRYPROBE ‏מאחורי דגל (‏500 ‏מכוון, **‏מחוץ ל-try**) → `formData()` (‏כישלון → **400**) → echo → ‏אימות (‏כישלון → **401**) → ‏פרסור (`null` → **200**) → `insertMessage` → **200** |
| ‏חריגה כלשהי | `WEBHOOK_SAVE_FAILED` ‏עם הגוף הגולמי, ‏ואז **200. ‏לעולם לא 500** |

**‏מאיפה בא ה-IP** — ‏בדיוק כמו היום, ‏כולל הקדימות:

```ts
verifyZadarma(cfg, {
	signature: request.headers.get('Signature'),
	result: form.get('result')?.toString() ?? null,
	clientIp: request.headers.get('cf-connecting-ip'),          // ← ‏מחליף את getClientAddress()
	forwardedFor: request.headers.get('x-forwarded-for')        // ← **‏גובר**, ‏כמו בקוד הקיים
});
```

‏מקומית `wrangler dev` ‏מזריק `cf-connecting-ip: ::1` ‏לבדו (‏עובדה 10) ‏ו-`.env` ‏מתיר
`::1` ⇒ ‏עובר בלי טריקים. ‏בייצור Cloudflare מזריקה את ה-IP ‏האמיתי.

**‏וגם כאן**: ‏כל תגובה נושאת `X-Ingest-Worker` (‏ראה קומיט 2).

**Verification**: `./dev/gate-ingest.sh` → ‏סעיף 3 ‏ירוק (4 ‏שורות). ‏סעיפים 5, 7, 9 ‏אדומים.

---

### ‏קומיט 4 — Service Binding ‏מ-Pages + ‏תאימות-אחורה (approach: integration)

**‏קבצים חדשים**:

```ts
// src/lib/server/ingest/index.ts   — ‏צד Pages. ‏אותה תבנית כמו initDB/initKV.
/** ‏רק מה שאנחנו קוראים לו. **‏לא** `fetch(request)` — ‏ראה עובדה 7. */
export interface IngestBinding {
	fetch(input: string, init?: RequestInit): Promise<Response>;
}

export function initIngest(platform?: App.Platform): void;
export function getIngest(): IngestBinding | null;

/** ‏אף אחת מהשלוש **‏אינה זורקת**. ‏כישלון = ‏ערך-נפילה + ‏לוג. */
export async function ingestSync(): Promise<PullResult>;
export async function ingestNumbers(): Promise<{ phoneNumber?: string; numbers: string[] }>;
export async function ingestWebhook(args: {
	provider: string; method: string; search: string;
	headers: Headers; clientIp: string; body: ArrayBuffer | null;
}): Promise<Response | null>;      // null = ‏אין binding בכלל
```

> 🔴 **‏שלוש מלכודות מדודות שהמימוש חייב לכבד**:
> 1. **`INGEST.fetch(request)` ‏נכשל** ‏ב-dev (`ERR_INVALID_URL`, ‏עובדה 7).
>    ‏תמיד `fetch(url, init)` ‏עם URL ‏מלא, ‏למשל `http://ingest.internal/…`.
> 2. **‏להעביר את `content-type`** ‏של הבקשה המקורית, ‏אחרת `formData()` ‏בצד
>    ‏השני נופל (‏עובדה 9).
> 3. **‏יעד שאינו רץ מחזיר 503, ‏לא זורק** (‏עובדה 5) ⇒ ‏חובה לבדוק `res.ok`.
>    ‏מי שמתעלם מהסטטוס יקבל "‏רענון" ‏שלא עשה כלום, ‏בשקט.

**‏קבצים שמשתנים**:

- `wrangler.jsonc` — ‏מוסיפים (‏הבנייה נמדדה עם השדה הזה, ‏עובדה 18):
  ```jsonc
  "services": [ { "binding": "INGEST", "service": "sms-inbox-ingest" } ]
  ```
- `src/app.d.ts` — `Platform.env.INGEST?: { fetch(input: string, init?: RequestInit): Promise<Response> }`
- `src/hooks.server.ts` — `initIngest(event.platform)` ‏ליד `initKV`/`initDB`.
- `src/lib/server/sms-service.ts`:
  - `pullProviders()` — ‏גוף חדש: `return ingestSync();` (‏החתימה ‏והטיפוס **‏זהים**).
  - `getAvailablePhoneNumbers()` — `(await ingestNumbers()).numbers`.
  - `getPhoneNumber()` — 🔴 **‏אינו משתנה.** ‏נשאר `env.API_USERNAME`, ‏סינכרוני.
    > ⚠️ **‏הבריף סתר את עצמו כאן ‏עד 23/08 ‏אחה"צ, ‏וזו שגיאה שלי (‏מרדכי), ‏לא של אליעזר.**
    > ‏שלושה מקומות (‏טבלת r1, ‏סיכון 9, ‏ש"פ 8) ‏אמרו "‏לא לגעת", ‏והשורה הזאת — ‏שהיא
    > ‏הסעיף **‏המבצעי** — ‏עדיין אמרה "‏מגיע מ-`ingestNumbers()`". ‏אליעזר ציית לסעיף המבצעי,
    > ‏וזו הייתה הבחירה הסבירה. ‏תוקן. ‏הנימוקים, ‏כולם מדודים:
    > (‏א) ‏הפונקציה **‏סינכרונית** ‏ונקראת inline ב-`+page.server.ts`; ‏המעבר הופך אותה ל-`Promise`.
    > (‏ב) `data.phoneNumber` **‏אינו נצרך באף `.svelte`** ⇒ ‏אפס תועלת נראית.
    > (‏ג) ‏המחיר אמיתי: `ingestNumbers()` **‏קורא ל-API ‏החי של זדרמה**, ‏ולכן כל טעינת-דף
    >     ‏מאומתת עולה מקריאה אחת לשתיים (‏כלב, ‏בדיקת-שלב, ‏ממצא 4).
    > (‏ד) `API_USERNAME` ‏אינו סוד — ‏הוא מספר-הטלפון של החשבון, ‏מוצג ממילא.
  - ‏מוחקים את היבוא של `getProviders`/`fetchDirectNumbers`.
- `src/routes/api/webhook/[provider]/+server.ts` — ‏הופך ל**‏פרוקסי**:
  - `GET` — ‏מעביר עם ה-query (‏שומר על `zd_echo`).
  - `POST` — ‏קורא `arrayBuffer()` **‏פעם אחת**, ‏שומר RAW ‏מאחורי הדגל, ‏מריץ
    ‏RETRYPROBE ‏מאחורי הדגל, ‏ואז מעביר עם: ‏כל כותרות המקור + `CF-Connecting-IP`
    ‏מ-`getClientAddress()` (‏בייצור זו **‏אותה כותרת** — ‏עובדה 19).
  - **‏שיקוף סטטוס**: ‏מחזיר את הסטטוס של ה-Worker **‏אם הוא < 500**, ‏אחרת **200**.
    ‏אין binding / 5xx / ‏חריגה ⇒ ‏לוג `WEBHOOK_FORWARD_FAILED` ‏עם הגוף הגולמי, ‏ואז 200.
    **‏לעולם לא 500** (‏פקודת-המשימה §3.2).
- **‏מחיקות**: `src/lib/server/providers/{index,types,yemot,zadarma}.ts` — ‏אחרי הקומיט
  ‏הזה אף קובץ ב-Pages אינו משתמש בהם. ‏עוגן — **‏הדפוס הרחב**, ‏כי שניים משלושת
  ‏אתרי-השימוש הם יבוא **‏יחסי** (`sms-service.ts:5-6`) ‏ו-`"server/providers"` ‏לבדו
  ‏מחמיץ אותם (‏אביגיל r1, ‏ממצא 3):
  ```bash
  grep -rnE "server/providers|from '\./providers|from '\.\./providers" src/    # ‏ריק
  [ -d src/lib/server/providers ] && echo EXISTS || echo gone                    # gone
  ``` (‏רשימת-הספקים המוכרים עוברת ל-`src/lib/ingest/zadarma.ts`
  ‏או ל-`types.ts` — ‏ה-Worker ‏הוא זה שמחזיר 404 ‏לספק לא מוכר.)
- `dev/gate-dedup.sh` §5 — **‏התאמה מחויבת-מציאות** (‏ראה סיכון 6):
  ‏שתי השורות `ZADARMA_PROBE_PAYLOAD` ‏ו-`ZADARMA_PROBE_SIG` ‏בודקות היום את הלוג
  ‏של **Pages**, ‏והקוד שמייצר אותן עבר ל-Worker. ‏ההתאמה: ‏להרים **Worker ‏לדיבאג**
  ‏באותה תבנית שבה הגייט כבר מרים שרת-דיבאג —
  `--name sms-inbox-ingest-debug --var DEBUG_WEBHOOK_RAW:1` (‏שניהם נמדדו, ‏עובדה 14),
  ‏פורט `GATE_PORT3`, ‏לוג נפרד — ‏לשלוח אליו webhook **‏ישירות** ‏ולבדוק את הלוג שלו.
  🔴 **`--name` ‏אינו קישוט**: ‏בלעדיו ה-Worker לדיבאג חוטף את הרישום הגלובלי
  ‏ומפנה אליו את ה-binding של Pages (‏עובדה 16).
  ‏שתי השורות האחרות (`WEBHOOK_RAW`, `RETRYPROBE→500`) ‏נשארות על Pages ‏ועוברות
  ‏כמו היום, ‏כי שני הפרובים האלה נשארים בפרוקסי.

**Verification**:
```bash
npm run check && npm run test:unit && npm run build
./dev/gate-ingest.sh          # ‏צפוי: **‏כל** ‏השורות ירוקות → GATE: PASS
grep -rnE "server/providers|from '\./providers|from '\.\./providers" src/ ; echo "‏חייב להיות ריק"
```

---

### ‏קומיט 5 — `limit`, ‏תיעוד, ‏וניקוי הערות (approach: manual)

- `src/lib/ingest/yemot.ts` — `YEMOT_DEFAULT_LIMIT = 500`.
  ⚠️ ‏מה שנמדד: `limit=500` ‏מתקבל ‏ומחזיר את כל השורות (54 ‏היום). ‏מה ש**‏לא**
  ‏נמדד: ‏התנהגות מעל 100 ‏שורות — ‏המאגר קטן מזה (‏עובדה 15ב). ‏אל תטען אחרת.
- `src/lib/server/db/dedup.ts` — ‏הערת-הפתיחה מדברת על זדרמה ב-`getProviders()`;
  `getProviders()` ‏נמחק. ‏לעדכן את הפסקה ⚠️ ‏כך שתתאר את `pullAll` (‏ימות בלבד),
  ‏ותשמור על אותה מסקנה: ‏המדיניות נגזרת מה**‏מסלול**, ‏לא משם-הספק.
- `docs/walkthrough.md` — ‏ערך חדש: ‏מה נעשה, ‏ואיך מרימים את שני השרתים.
- `README.md` — ‏פסקה קצרה על `workers/ingest/` ‏ועל `--persist-to`.
- `.env.example` — ‏הערה: ‏אישורי הספקים נצרכים ע"י ה-**Worker** (`--env-file .env`),
  ‏ובייצור הם `wrangler secret put` **‏על ה-Worker**, ‏לא על Pages.

**Verification**: ‏השער ‏עדיין `PASS`; `npm run test:unit` ‏ירוק; ‏המשיכה עדיין מחזירה שורות.

---

## §5 — DoD ‏ניתן-לאימות

> ‏כל שורה = ‏פקודה. ‏אין "‏הכל עובד". **‏סדר הרצת ארבעת השערים אינו שרירותי** —
> ‏ראה DoD 6-9 ‏ואת סיכון 8.

| # | ‏בדיקה | ‏איך |
|---|---|---|
| 1 | typecheck ‏של Pages | `npm run check` → `0 errors and 0 warnings` |
| 2 | typecheck ‏של ה-Worker | `npx tsc -p workers/ingest/tsconfig.json --noEmit` → exit 0 |
| 3 | ‏יוניט | `npm run test:unit` → `0 fail`, ‏ולפחות **101** ‏עוברים (‏בסיס) + ‏החדשים |
| 4 | build | `eval "$(fnm env --shell bash)"; fnm use 22; npm run build` → `✓ built`, exit 0 |
| 5 | **‏שער הסלייס** | `./dev/gate-ingest.sh` → `GATE: PASS` (‏כל **27** ‏השורות). ⚠️ ‏השער **‏מוחק 5 ‏שורות ימות** ‏ומסתמך על הסנכרון שבתוכו כדי להחזירן |
| 6 | ‏רגרסיה — utc | `./dev/gate-utc.sh` → `GATE: PASS`. **‏להריץ לפני 7 ‏ו-8** |
| 7 | ‏רגרסיה — M2M API | `./dev/gate-m2m-api.sh` → `PASS`. ⚠️ ‏משאיר שורת-ימות ערומה |
| 8 | ‏רגרסיה — dedup | `GATE_LOG=/tmp/ingest-dev-$GATE_PORT.log GATE_PORT2=<‏פנוי> GATE_PORT3=<‏פנוי> ./dev/gate-dedup.sh` → `PASS`. ⚠️ ‏עושה `DROP TABLE` — **‏אחרון** |
| 9 | ‏שחזור המצב אחרי 7-8 | `rm -rf .wrangler/state && cp -r ../../.wrangler/state .wrangler/state`, **‏ואז הרם מחדש את שני שרתי הפיתוח**, ‏ואז DoD 6 ‏שוב → `PASS`. 🔴 **‏ההרמה-מחדש אינה אופציונלית**: ‏החלפת `.wrangler/state` ‏תחת `vite dev` ‏חי שוברת לו את ה-D1 — `SQLITE_CANTOPEN` ‏ו-`/api/messages` → **500** ‏עד restart. ‏נמדד (‏כלב, ‏בדיקת-שלב, ‏ממצא 3): ‏מי שלא יידע יחשוב ששבר את ה-API |
| 10 | **‏ה-Worker נופל — ‏הממשק חי** | ‏הרוג את ה-Worker (‏רק ה-PID ‏שלך), ‏ואז שלוש בדיקות: (‏א) `curl -X POST -H "Authorization: Bearer $KEY" "$BASE/api/sync"` → **200** ‏ו-`errors` **‏אינו ריק**; (‏ב) `curl -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $KEY" "$BASE/api/messages"` → **200**; (‏ג) `curl -o /dev/null -w '%{http_code}' "$BASE/"` → **200**. ‏ואז הרם מחדש. 🔴 **‏את `errors` ‏בודקים ב-`/api/sync` ‏ולא ב-`/api/messages`**: ‏האחרון עובר דרך `syncThrottled`, ‏ובתוך חלון החנק (‏ברירת מחדל 5 ‏שניות; `REFRESH_THROTTLE_SEC` ‏אינו ב-`.env`) ‏הוא מחזיר `errors: []` **‏בלי למשוך בכלל** — ‏נמדד, ‏אביגיל r1 ‏ממצא 4 |
| 11 | **‏ה-webhook לא מחזיר 500 ‏גם כשה-Worker מת** | ‏באותו מצב: `curl -o /dev/null -w '%{http_code}' -X POST -F "event=SMS" "$BASE/api/webhook/zadarma"` → ‏**‏לא** 5xx (‏פקודת-המשימה §3.2) |
| 12 | ‏ה-cron מושך באמת | ‏עם Worker חי: `curl "$W/__scheduled"` → 200, ‏ובלוג ‏שלו `{"inserted":…,"errors":[]}` |
| 13 | ‏אין אישורי-ספק ב-Pages | `grep -rlE 'ZADARMA_(SECRET\|KEY)\|YEMOT_API_KEY\|API_PASSWORD' src/routes src/lib/server` → ‏ריק |
| 14 | ‏אין שאריות של השכבה הישנה | ‏הדפוס הרחב מקומיט 4 → ‏ריק · ‏ו-`src/lib/server/providers/` ‏אינה קיימת |
| 15 | ‏אין יתומים | `ss -ltnH "sport = :$GATE_PORT"` ‏ו-`… :$GATE_WORKER_PORT` ‏ריקים אחרי הכיבוי; `ls ~/.config/.wrangler/registry/` ‏בלי `sms-inbox-ingest-debug` |
| 16 | ‏תיעוד | `docs/walkthrough.md` ‏עודכן · ‏סטיות מתועדות בסוף הבריף |
| 17 | ‏ניקיון | `git status` — ‏אין קבצים לא-מכוונים (‏במיוחד `.probe*`, ‏לוגים, `.wrangler`) |

> ⚠️ **DoD 5-8 ‏דורשים ‏את ‏**‏שני**‏ ‏השרתים חיים** (Pages + Worker). ‏שער שרץ בלי
> ‏ה-Worker ייתן ABORT (‏אחרי קומיט 0) — ‏וזו התנהגות נכונה, ‏לא תקלה.

---

## §6 — ‏סיכונים ‏ומיטיגציות

| # | ‏סיכון | ‏מקור | ‏מיטיגציה |
|---|---|---|---|
| 1 | **‏ה-Worker כותב ל-D1 ‏אחר** ‏ואף אחד לא שם לב | ‏עובדה 11 | `--persist-to "$PWD/.wrangler/state"` ‏ב-§0; ‏ושורת-השער «‏ההודעה נכתבה ל-D1 ‏דרך ה-binding» ‏נופלת בדיוק במצב הזה |
| 2 | **‏התנגשות שם ב-dev registry**: `wrangler dev` ‏אחר בשם `sms-inbox-ingest` ‏חוטף את הקריאות; **‏וכשהוא נסגר הוא מוחק את הרישום ‏ואיש אינו נרשם מחדש** ⇒ 503 ‏קבוע ‏בזמן ששני התהליכים חיים | ‏עובדות 16 ‏ו-22 — ‏השני **‏נמדד בפועל ‏במהלך הסלייס הזה** ‏והאדים שער שלם | ‏השורה «‏נכתבה ל-D1» ‏תופסת Worker זר (‏הוא כותב ל-D1 ‏זר). ‏להיעלמות-הרישום: `ls ~/.config/.wrangler/registry/` ‏לפני ההרצה, ‏והרמה-מחדש כריפוי |
| 3 | **‏הודעה אבודה בחלון-המעבר** | ‏פקודת-המשימה §3.3 | ‏הראוט ב-Pages נשאר ‏ומעביר; ‏ארבע שורות-שער (§5 ‏החדש) ‏מוכיחות שהמסלול הישן חי |
| 4 | **‏אישורים הוסרו מ-Pages ‏ו-Worker נופל ⇒ ‏מסירה שמגיעה ל-Pages ‏אבודה** | ‏נגזרת ישירה של §2 ‏בפקודת-המשימה | ‏מודע ‏ומקובל: ‏זה **‏אותו חלון** ‏שבו גם המסלול הישיר ל-Worker היה נכשל. ‏מה שכן נדרש: ‏לוג `WEBHOOK_FORWARD_FAILED` **‏עם הגוף הגולמי** — ‏הראיה היחידה שנשארת. ‏מתועד ב-`docs/decisions` |
| 5 | **`INGEST.fetch(request)` ‏ייכתב לפי התיעוד** ‏וייפול רק ב-dev | ‏עובדה 7 | ‏נאסר מפורשות בקומיט 4; ‏השער תופס |
| 6 | **`gate-dedup.sh` §5 ‏מאדים על מימוש נכון** — ‏הפרובים עברו ל-Worker | ‏קריאת הקוד (`dev/gate-dedup.sh`, ‏שתי שורות `ZADARMA_PROBE_*`) | ‏התאמה מתוכננת בקומיט 4, ‏עם Worker-דיבאג ‏בשם **‏אחר** (`--name`, ‏עובדה 14). **‏לא למחוק את השורות** — ‏אביגיל הוסיפה אותן בכוונה (r1 ‏ממצא 5) |
| 7 | **‏הידוק שקט של אימות-החתימה** ⇒ ‏מחיקת הודעות אמיתיות | ‏עובדה 20 | ‏טסט ייעודי ב-`zadarma.test.ts` ‏שנועל «‏חתימה חסרה ⇒ ‏מתקבל». ‏שינוי המדיניות = ‏החלטה נפרדת (§9 ש"פ 2) |
| 8 | **‏שערי-הרגרסיה מרעילים זה את זה**: m2m ‏מזריק שורת-ימות ערומה ‏ואינו מוחק; dedup ‏עושה `DROP TABLE` ‏ומוחק את שורות ימות | ‏קריאת שני השערים + ‏סיכון 8 ‏בבריף utc | ‏סדר קשיח ב-DoD 6→7→8, ‏ואז שחזור (DoD 9) |
| 9 | **`data.phoneNumber` ‏הוא נקודה עיוורת מוחלטת** — ‏אין לו צרכן ב-`.svelte` ‏ואין שער שנוגע בו | ‏אביגיל r1 ‏ממצא 5 (`grep -rn "phoneNumber\b" src/routes/+page.svelte src/lib/components/*.svelte` → ‏רק הרבים) | **‏לא נוגעים בו**: `getPhoneNumber()` ‏נשאר `env.API_USERNAME` ‏סינכרוני (‏קומיט 4). ‏אין שינוי ⇒ ‏אין רגרסיה. `gate-m2m-api.sh` §2 ‏מכסה את `/api/numbers` — ‏שהוא **‏כן** ‏עובר ל-binding — ‏ודורש בדיוק שני מספרים |
| 14 | **‏שורה ירוקה-בבסיס נקראת כראיה** ‏שה-binding עובד | ‏אביגיל r1 ‏ממצא 1 (‏חמש שורות עברו על הבסיס) | ‏כותרת `X-Ingest-Worker` ‏בשורות §5, ‏וטבלת-הגנה **‏מדודה** ‏בקומיט 0 ‏שמסמנת במפורש אילו שורות ירוקות-בבסיס ‏ומה תפקידן |
| 15 | **‏שער שמוחק שורות ‏והסנכרון נכשל** ⇒ 5 ‏שורות ימות חסרות ב-D1 ‏המקומי | ‏עיצוב §9 ‏החדש (‏אביגיל r1 ‏ממצא 2) | ‏נמחקות **‏החמש האחרונות** ‏במכוון (‏שורת-העוגן של `gate-utc` ‏מ-16/08 ‏אינה ביניהן); ‏שחזור: ‏סנכרון מוצלח ‏או העתקה מחדש של `.wrangler/state` |
| 10 | **‏פורט/‏שרת זר** — ‏הכשל שחזר בפרויקט הזה ‏חמש פעמים | ‏בריף utc r4-r6 | ‏תנאי-מוקדם ‏בשער ‏על **‏שני** ‏הפורטים (‏קומיט 0), `${GATE_PORT:?}`, ‏ומאגר פורטים ב-§0 |
| 11 | ‏`compatibility_date` ‏עתידי ⇒ ‏אזהרה בכל הרמה | ‏נמדד (‏נופל אחורה ל-2026-03-10) | ‏מתועד כאזהרה שפירה. **‏אל תשנה את התאריך** — ‏הוא זהה ל-Pages בכוונה |
| 12 | ‏פורמט הלוג של pino ב-workerd שונה מזה שב-Pages (‏נמדד: `{ component: 'api' } { n: 58 } STORE_OK`) | ‏עובדה 12 | ‏לא לבנות שורת-שער שמסתמכת על **‏הפורמט** ‏בלוג ה-Worker — ‏רק על נוכחות מחרוזת (`grep`) |
| 13 | ‏שינוי לא-מכוון ב-API ‏לסוכנים | §2 | `gate-m2m-api.sh` ‏במלואו הוא חוזה ה-API |

---

## §7 — Escalation triggers

‏עצור ‏ושאל את מרדכי (‏אל תמציא פתרון):

1. **Service Binding אינו נתמך בפועל** ‏בהגדרה של הפרויקט — ‏תנאי-עצירה 1
   ‏בפקודת-המשימה. (‏נמדד שהוא **‏כן** ‏נתמך; ‏אם המדידה לא משתחזרת אצלך — ‏זו עצירה.)
2. **‏מתברר שצריך לגעת בייצור כדי לאמת** — ‏תנאי-עצירה 2. ‏אין `--remote`, ‏אין deploy.
3. ‏שינוי סכימת D1 ‏או ‏מיגרציה נדרשים — ‏מחוץ ל-scope.
4. ‏שינוי בחוזה ה-API ‏לסוכנים ‏(`/api/messages`, `/api/numbers`, `/api/sync`).
5. ‏רצון לשנות את מדיניות אימות-החתימה (‏סיכון 7).
6. ‏רצון **‏למחוק** ‏שורת-שער כלשהי, ‏בכל אחד מארבעת השערים.
7. ‏פתחת 3+ ‏גישות לאותה בעיה ‏ואף אחת לא עבדה.
8. ‏הבריף סותר את עצמו, ‏או סותר את מה שאתה מודד.

---

## §8 — Complexity score

| ‏פרמטר | ‏ניקוד |
|---|---|
| Cross-store data flow ‏חדש (Pages ↔ Worker ↔ D1) | +2 |
| Protocol contract ‏חדש (`/internal/*`, ‏פרוקסי-webhook) | +2 |
| Refactor ‏של קוד קיים (‏חילוץ הקליטה) | +1 |
| >5 ‏קבצים ב->2 ‏"‏חבילות" (`src/`, `workers/`, `dev/`) | +1 |
| ‏תיאום אסינכרוני (`scheduled` + binding + ‏שני שרתים מקומיים) | +2 |
| ‏האזור החזיר באג-ייצור לאחרונה (‏דדופ שבלע 6 ‏הודעות) | +2 |
| TDD ‏חלקי (‏המודולים המחולצים ‏עם טסטים) | -1 |
| Deploy ‏לייצור מיד | 0 (‏אינו נפרס) |

**Score**: **8 / 10** → **`calev-heavy`**, ‏בהתאמה לפקודת-המשימה §5 («‏כלב מלא»).

**‏בדיקת-שלב**: ‏אחרי **‏קומיט 4** (‏הקומיט שמחליף את מסלול-הכתיבה של Pages).

---

## §9 — ‏שאלות פתוחות

| # | ‏שאלה | ‏ברירת מחדל | ‏חוסם? |
|---|---|---|---|
| 1 | ‏חשיפה ציבורית של ה-Worker: `workers_dev`, routes, ‏וכתובת ה-webhook | ‏לא נוגעים. ‏הקונפיג אינו קובע routes; ‏ההגנה על `/internal/*` ‏היא `API_KEY`. ‏הפריסה ‏והכתובת — ‏פעולת משתמשת (§7 ‏בפקודת-המשימה) | ❌ |
| 2 | ‏להדק «‏חתימה חסרה ⇒ ‏דחייה»? | **‏לא בסלייס הזה.** ‏דורש ראיה שזדרמה **‏תמיד** ‏חותמת; ‏טעות כאן = ‏מחיקת הודעות. ‏נעול בטסט | ❌ |
| 3 | ‏האם החנק (`REFRESH_THROTTLE_SEC`/KV) ‏עובר ל-Worker? | **‏לא.** ‏נשאר ב-Pages ‏כמו היום; ‏ל-Worker אין binding ‏ל-KV. ‏ה-cron מושך ללא חנק — ‏כמו `syncNow` ‏היום | ❌ |
| 4 | ‏מרווח ה-cron | `*/5 * * * *`. ‏מגבלת-הקצב של ימות אינה ידועה; 5 ‏דקות הוא השמרני מבין הסבירים | ❌ |
| 5 | ‏האם `pullAll` ‏צריכה למשוך גם מזדרמה? | ‏לא — `fetchMessages()` ‏שלה מחזירה `[]` (‏אין API). ‏מתועד ב-`dedup.ts` | ❌ |
| 6 | ‏מה קורה למסירה שמגיעה ל-Pages ‏כשה-Worker מת? | ‏אבודה, ‏עם לוג `WEBHOOK_FORWARD_FAILED` ‏הכולל את הגוף הגולמי. ‏סיכון 4 — ‏נגזרת מקובלת של §2 ‏בפקודת-המשימה | ❌ |
| 7 | ‏האם להעלות `limit` ‏מעבר ל-500? | ‏לא. 500 ‏נמדד כמתקבל; ‏מעל זה אין ראיה **‏ואין מה למדוד** (‏המאגר בן 54) | ❌ |
| 8 | ‏האם `API_USERNAME` ‏הוא "‏אישור" ‏שצריך לעזוב את Pages? | **‏לא.** ‏הוא מספר-הטלפון של החשבון, ‏מוצג ממילא בממשק, ‏ואינו מאפשר גישה לשום דבר בלעדיו. ‏מה שעובר ל-Worker: `API_PASSWORD`, `YEMOT_API_KEY`, `ZADARMA_KEY`, `ZADARMA_SECRET`. ‏דפוס ה-grep בשער נגזר מההחלטה הזאת | ❌ |
| 9 | ‏האם `X-Ingest-Worker` ‏חושף מידע בייצור? | ‏חושף שרכיב בשם הזה טיפל בבקשה. ‏המחיר אפסי ‏מול הערך: ‏זו הראיה היחידה שהשער יכול למדוד. ‏אם המשתמשת תתנגד — ‏להחליף לערך אטום | ❌ |

**‏אין ש"פ ‏חוסמת.**

---

## ‏סטיות מהתכנון (‏מתעדכן ע"י ‏אליעזר תוך כדי)

> ‏כל סטייה מהבריף — ‏כאן, ‏עם הנימוק ‏ועם מה שנמדד.

1. **`--env-file`/`--persist-to` ‏יחסיים היו הכיוון המקורי ב-§0, ‏והתגלו שגויים.**
   ‏בקומיט 2, `--env-file .env` (‏יחסי) ‏מתוך שורש ה-worktree, ‏עם `-c workers/ingest/wrangler.jsonc`
   ‏(‏תת-תיקייה), ‏לא הזריק **‏אף** ‏משתנה ל-Worker — ‏בלי אזהרה, ‏בלי חריגה — ‏ו-`/internal/numbers`
   ‏החזיר 503 ("API_KEY is not configured"). ‏אותה מחלקת-באג בדיוק כמו `--persist-to`
   ‏(‏עובדה 11 המקורית): ‏שני הדגלים נפתרים **‏יחסית לתיקיית הקונפיג**, ‏לא ל-CWD.
   ‏תוקן ל-`--env-file "$PWD/.env"`. ‏כלב, ‏בבדיקת-השלב אחרי קומיט 4, ‏מדד שוב את אותה
   ‏מלכודת במפורש (‏עובדה 21) ‏ואישר את התיקון; ‏הבריף r1 ‏עודכן בהתאם ב-§0.
2. **תיעוד עם נתיב-ליטרלי ישן.** ‏בקומיט 1, ‏הערות-הפתיחה של קבצי `src/lib/ingest/*`
   ‏ציטטו מילולית את הנתיב הישן `src/lib/server/providers/…` — ‏זה יצר התאמה-שקרית
   ‏קבועה בשורת-השער "‏אין שאריות של providers/" (§7, ‏קומיט 0). ‏נוסח מחדש בלי
   ‏המחרוזת הליטרלית **‏לפני** ‏הקומיט (‏לא נחשף בשער בפועל).
3. **`grep -lc 'scheduled' … \|\| echo 0`** — ‏שורת-השער "‏מייצא scheduled" (‏קדמה לקומיט 0,
   ‏לא חלק מהבריף) שילבה `-l`+`-c` ‏סותרים: `-l` ‏מנצח ‏ומדפיס שם-קובץ במקום ספירה,
   ‏ולכן ההשוואה ל-`1` ‏לא הייתה יכולה לעבור לעולם — ‏גם עם `scheduled()` ‏אמיתי בקוד.
   ‏תוקן ל-`grep -q 'async scheduled(' … && echo yes \|\| echo no` (‏קומיט 2).
4. **ספירת שורות-השער בבריף (28 ‏מול 27 בפועל) אחרי קומיט 0.** ‏הבריף המקורי טען
   "28 ‏שורות". ‏בפועל: 15 ‏שורות `chk` ‏חדשות + 12 ‏קיימות = **‏27**. ‏לא סטייה בקוד —
   ‏סטייה בפרוזת-הבריף. ‏תוקן בבריף עצמו (r1, DoD 5) ‏ואומת שוב ‏ע"י כלב (‏ממצא 5).
5. **`Response` ‏לא עובר `instanceof` ‏בין realms.** ‏בקומיט 4, `ingestWebhook()` ‏קיבל
   ‏את ה-`Response` ‏שחזר מ-`INGEST.fetch()` (‏מ-`workerd`, ‏דרך `getPlatformProxy`) ‏ובנה
   ‏עליו `instanceof Response` ‏בצד SvelteKit dev (Node) — ‏נכשל: "handler should return
   ‏a Response object", 500 ‏ללקוח, **‏אף שהכתיבה ל-D1 כבר הצליחה**. ‏תוקן: `await raw.arrayBuffer()`
   ‏ואז `new Response(...)` ‏מקומי עם הסטטוס/כותרות/גוף המקוריים.
6. **הריגת עץ-תהליכים לא מדויקת בבדיקת DoD 10 (‏לא בקוד המוצר — ‏בתהליך הבדיקה עצמו).**
   ‏ניסיון "‏להרוג את ה-Worker" סינן לפי שם-תהליך (`workerd`/`wrangler`) ‏רחב מדי ‏והרג
   ‏בטעות `workerd` ‏פנימי **‏של Pages עצמו** (KV/D1 ‏של `getPlatformProxy`) — `/api/messages`
   ‏קרס ל-500 ‏עם `ECONNREFUSED`, ‏לא קשור ל-Worker של ingest. ‏תוקן ע"י זיהוי עץ-התהליכים
   ‏המדויק (‏שרשרת `--ppid` ‏מ-`npx wrangler dev` ‏עד ‏שני ה-`workerd`) ‏לפני הריגה.
7. **`getPhoneNumber()` — ‏הבריף סתר את עצמו.** ‏שלושה מקומות (‏טבלת r1, ‏סיכון 9, ‏ש"פ 8)
   ‏אמרו "‏לא לגעת", ‏אבל הסעיף המבצעי (§4 ‏קומיט 4 המקורי) ‏אמר "‏מגיע מ-`ingestNumbers()`".
   ‏אליעזר מימש לפי הסעיף המבצעי (‏הבחירה הסבירה נוכח סתירה), ‏והפך את `getPhoneNumber()`
   ‏לאסינכרונית דרך ה-binding. ‏כלב, ‏בבדיקת-השלב, ‏מדד שזה מכפיל כל טעינת-דף מאומתת
   ‏מקריאה אחת לשתיים ל-API ‏החי של זדרמה (‏ממצא 4), ‏בזמן ש-`data.phoneNumber` ‏אינו נצרך
   ‏באף `.svelte`. ‏הבריף תוקן (r1); ‏אליעזר החזיר את `getPhoneNumber()` ‏לסינכרונית,
   ‏קוראת `env.API_USERNAME` ‏ישירות — ‏commit נפרד לפני קומיט 5. `getAvailablePhoneNumbers()`
   ‏נשארה דרך ה-binding.
8. **`YEMOT_DEFAULT_LIMIT: 100 → 500` (‏קומיט 5) — ‏נמדד חלקית בלבד.** ‏מה שנמדד:
   `limit=500` ‏מתקבל ‏ומחזיר את כל 54 ‏השורות הקיימות, ‏בלי דחייה ‏ובלי קיצוץ. ‏מה **‏שלא**
   ‏נמדד ‏ולא ניתן למדידה היום: ‏התנהגות מעל 100 ‏שורות — ‏המאגר המקומי קטן מזה (‏עובדה 15ב).
   ‏זו עובדה מדודה, ‏לא תקלה — ‏כך היה מתוכנן מראש (§9 ש"פ 7).
9. **סבב תיקונים אחרי בדיקת-השלב (על גבי `89ee4c6`) — שני דוחות כלב, ארבעה תיקוני-קוד.**
   ‏שני דוחות בדיקת-שלב נכתבו במקביל על אותו commit: `ingest-worker-calev-phase4.md`
   (verdict GO, 0 באגים בקוד המוצר) ‏ו-`ingest-worker-calev.md` (verdict PARTIAL, 8 ממצאים —
   ‏השני מדד תנאים שהראשון לא נתקל בהם, בעיקר Worker-מת). ‏ארבעה מהממצאים תוקנו:
   - **ממצא 2 (🔴, רגרסיה בחוזה קפוא)**: `/api/numbers` החזיר `200 {"numbers":[]}`
     ‏כשה-Worker מת — לפני קומיט 4 המספר הגיע מ-`env` ולכן היה תמיד לפחות אחד; אחרי
     ‏קומיט 4 אין הבדל בין "אין מספרים" ל"הקליטה מתה". תוקן: `ingestNumbers()`
     (`src/lib/server/ingest/index.ts`) מחזירה `ok: boolean`, ‏ו-`/api/numbers/+server.ts`
     ‏מחזיר `503` כש-`ok === false` במקום `200` עם רשימה ריקה. `+page.server.ts` לא שונה —
     ‏ממשיך להשתמש ב-`getAvailablePhoneNumbers()` ‏הרגילה ומרנדר תמיד (§8ב בפקודת-המשימה).
     ‏נמדד ידנית: Worker מת → `503`; Worker חי → `200` עם שני מספרים (אי-רגרסיה, גם דרך
     `gate-m2m-api.sh §2`).
   - **ממצא 6 (🟡, `zd_echo` נכשל בחלון-התקלה)**: `GET /api/webhook/zadarma?zd_echo=X`
     ‏החזיר `OK` ‏ולא `X` כשה-Worker מת — אימות-האנדפוינט בפאנל של זדרמה נכשל בדיוק כשהתשתית
     ‏למטה. תוקן ב-`src/routes/api/webhook/[provider]/+server.ts`: בנפילה ל-503/אין-binding,
     ‏אם `zd_echo` קיים בשאילתה — מוחזר הערך עצמו במקום `OK`. נמדד ידנית: Worker מת →
     `zd_echo=ping123` מחזיר גוף `ping123`; Worker חי → אותה התנהגות (אי-רגרסיה).
   - **ממצא 8 (🟡, הפרוקסי מעביר cookie/authorization)**: `ingestWebhook()` העתיק את כל
     ‏כותרות-הבקשה כמות שהן ל-Worker, כולל `cookie`/`authorization` של סשן הדפדפן —
     ‏זדרמה/ימות לא שולחים אותן, ואין ל-Worker בהן צורך. תוקן: `headers.delete('cookie')`
     ‏ו-`headers.delete('authorization')` לפני ההעברה; שאר הכותרות (`signature`,
     `content-type`, `cf-connecting-ip`, `x-forwarded-for`) ‏לא שונו.
   - **ממצא 4 (🟡, DoD 15 נכשל — רשומת debug יתומה)**: `dev/gate-dedup.sh §5ב` הרג את
     Worker-הדיבאג ב-`kill -9`, ‏ו-wrangler לא הספיק למחוק את רשומתו מרישום ה-dev — נשארה
     `sms-inbox-ingest-debug` ‏עם פורט מת. תוקן: `killtree` מקבל סיגנל כפרמטר; §5ב שולח
     `TERM` ‏קודם, ‏ממתין עד 5 שניות, ‏ורק אם התהליך עדיין חי שולח `KILL`. נוספה שורת-`chk`
     ‏חדשה ב-`gate-dedup.sh §5ב` שבודקת שהרשומה נעלמה (אינה קשורה למניין 27/28 של
     `gate-ingest.sh` בסטייה 4 לעיל — שער אחר). נמדד: `gate-dedup.sh` → `PASS`, ‏ואחריו
     `~/.config/.wrangler/registry/` בלי `sms-inbox-ingest-debug`.

   ‏שני ממצאים נוספים מ-`calev.md` (5 — חטיפת-רישום בין Workers זרים מאותו worktree,
   3 — `getPhoneNumber()` הכפילה קריאות) **‏לא תוקנו כאן**: (5) הוא מאפיין תפעולי של
   `wrangler dev` ‏ולא באג-קוד — כבר מתועד בסיכון 2 ובמלכודות §0; (3) כבר תוקן בקומיט
   ‏נפרד לפני קומיט 5 (סטייה 7 לעיל). ‏במהלך הבדיקה הידנית של הסבב הזה נצפתה שוב אותה
   ‏חטיפת-רישום בפועל: `wrangler dev` זר (פורט 8801, לא שלי) עלה על אותו worktree תוך כדי
   ‏העבודה, ‏ושני התהליכים חולקים שם-worker וברירת-מחדל `--persist-to` — בדיוק סיכון 2.
   ‏כשה-Worker שלי ירד (כיבוי מכוון בסוף הסבב), הרישום המשותף התרוקן ולא שוחזר אוטומטית
   ‏(אותה תופעה שסיכון 2 מתאר). לא נגעתי בתהליך הזר. ‏הסיכון עצמו נותר פתוח ברמת הכלים —
10. **‏סבב תיקונים אחרי אימות-דיף של אביגיל (על גבי `aa72d55`) — שלושה חוסמים 🔴 ותיקון**
    **‏אחד 🟡, ‏כולם מחוץ לגבול שהבריף בדק (‏מעבר לייצור).** אביגיל בדקה את הדיף
    (`913b287..aa72d55`) ‏במקום את הבריף, ‏ומדדה שלושה מסלולים שבהם הקליטה מתה
    ‏בייצור **‏וכל משטח-תצפית מדווח הצלחה** — ‏בדיוק המצב שפקודת-המשימה קמה למנוע.
    ‏אפס באגים בקוד המוצר עצמו; ‏כל הממצאים הם בפער שבין "‏עובד בשני שרתי-dev" לבין
    "‏מגיע לייצור".
    - **‏ממצא 2 (🔴, ‏רשימת-ה-IP)**: `.env` ‏מחזיק ערך-פיתוח ל-`ZADARMA_ALLOWED_IPS`
      (`127.0.0.1,::1`) — ‏אם הוא יגיע ל-Worker ‏בייצור (‏למשל דרך `bulk .env`, ‏כמו
      ‏שהסקריפט הישן עשה ל-Pages), ‏כל מסירה אמיתית מזדרמה תידחה ‏ב-401 **‏בלי שום סימן**.
      ‏תוקן: `hasLoopbackIP()` (`src/lib/ingest/zadarma.ts`) — ‏פונקציה טהורה, נבדקה
      ‏ביוניט־טסט (TDD, RED מאומת) — ‏מפעילה `apiLogger.warn` ‏בכל אימות-webhook כשהרשימה
      ‏בפועל מכילה loopback. ‏נמדד: 5 ‏אזהרות בלוג הריצה המקומית (‏כצפוי — `.env` ‏המקומי
      ‏משתמש בדיוק בערך הזה). ‏שורות-שער חדשות בשני הכיוונים (`dev/gate-ingest.sh §3, §10`):
      IP ‏מחוץ לרשימת-הפיתוח → 401 (‏מול ה-Worker הרגיל), ‏ו-IP **‏אמיתי** ‏של זדרמה
      (`185.45.152.40`) → 200 ‏מול Worker-דיבאג עם ברירת-המחדל של הייצור
      (`--var ZADARMA_ALLOWED_IPS:` ‏ריק, `--name` ‏אחר). ‏שתי השורות נמדדו — כל אחת
      ‏הופעלה בנפרד וניתן להראות שהיא נכשלת אם ההגנה תוסר.
    - **‏ממצא 3 (🔴, `scheduled()` ‏שקרי)**: `pullAll` ‏בולעת שגיאת-ספק ומחזירה אותה
      ‏כערך — `scheduled()` ‏לא היה יכול "‏לתת לחריגה לעבור" ‏כי אין חריגה, ‏בניגוד
      ‏להבטחה בהערה. ‏נמדד: ‏עם ימות בלתי-נגישה, `/__scheduled` ‏החזיר 200 ‏ולוח-המחוונים
      ‏של Cloudflare היה מראה "100% ‏הצלחה" ‏בזמן שהקליטה מתה. ‏תוקן: `pullFailed()`
      (`src/lib/ingest/pull.ts`, TDD) — `errors.length > 0 && inserted === 0` — ‏זורקת
      ‏מפורשות אחרי שהתוצאה כבר נרשמה בלוג (‏הראיה נשארת גם כשזורקים). ‏ההערה בקוד
      ‏עודכנה לתאר את מה שקורה בפועל, לא את מה שהיה קורה אילו `pullAll` ‏הייתה זורקת.
      ‏נמדד ‏בשני הכיוונים: ‏ימות נגישה → `/__scheduled` ‏נשאר 200 (`gate-ingest §4`);
      ‏ימות בלתי-נגישה, ‏מול Worker-דיבאג נפרד (`--var API_URL:http://127.0.0.1:9/`)
      → `/__scheduled` ‏מאדים ‏ל-500 (`gate-ingest §10`).
    - **‏ממצא 1 (🔴, ‏אין דרך לפרוס את ה-Worker)**: `package.json` ‏לא השתנה בדיף,
      `deploy:cloudflare-secrets` ‏עדיין `wrangler pages secret bulk .env` (‏כל 14
      ‏המפתחות, ‏כולל ארבעת סודות-הספקים, ‏ל-Pages — ‏הבעלים הישן), ‏ו-`deploy:cloudflare`
      ‏היה פורס Pages ‏עם binding ‏לשירות שלא קיים. ⚠️ **‏לא נפרס דבר — ‏רק נכתב המסלול.**
      ‏תוקן: `deploy:ingest` (`wrangler deploy -c workers/ingest/wrangler.jsonc`),
      `deploy:cloudflare` ‏עכשיו מריץ Worker ‏ואז Pages ‏בסדר הנכון,
      `deploy:ingest-secrets` (`dev/deploy-secrets-ingest.sh`) — ‏רשימה מפורשת (`wrangler
      secret put`, ‏לא `bulk`) בלי `ZADARMA_ALLOWED_IPS`, ‏ו-`deploy:cloudflare-secrets`
      **‏חסום** ‏עם הודעה שמפנה לראנבוק (‏לא הוחלף אוטומטית — ‏הסיכון בסינון-אוטומטי של
      ‏סודות גבוה מדי בלי אפשרות ‏להריץ `--remote` ‏ולבדוק). ‏ראנבוק-פריסה מלא נכתב
      ‏ב-`README.md § פריסה לייצור` — ‏סדר, ‏רשימת-סודות מדויקת, ‏והסרת סודות-הספקים
      ‏שכבר יושבים על Pages (`wrangler pages secret delete`).
    - **‏ממצא 4 (🟡, ‏אין כיסוי ל-`src/lib/server/ingest/index.ts`)**: הקובץ מייבא
      `$env/dynamic/private` ‏ברמת המודול — `node --test` ‏לא מסוגל לפתור virtual module
      ‏של SvelteKit ‏(‏נבדק: `ERR_MODULE_NOT_FOUND`), ‏ולכן לא ניתן לייבא אותו כלל
      ‏ליוניט־טסט. ‏הלוגיקה הטהורה של `ingestWebhook()` (‏סינון כותרות, קידוד הספק,
      ‏בניית ה-`Response` המקומי, ‏אי-זריקה בכשל binding) ‏חולצה ל-`$lib/ingest/webhookProxy.ts`
      ‏(‏קובץ חדש, ‏בלי `$env` — ‏אותו דפוס כמו `pull.ts`/`zadarma.ts`/`yemot.ts`),
      ‏עם 6 ‏טסטים חדשים (TDD, RED מאומת). `src/lib/server/ingest/index.ts` ‏הפך לעטיפה
      ‏דקה: `getIngest()` ‏ואז האצלה. ‏השומר על `$lib/server` (‏הערה ג2 בדוח אביגיל) לא
      ‏נפגע — ‏הקובץ עדיין מייבא `$env` ‏ברמת המודול, ‏בדיוק כמו לפני.
    - **‏ממצא 7 (🟢, ‏סלאש-סופי)**: הרג'קס ב-Worker לא סבל `/api/webhook/zadarma/`
      (‏זדרמה מחזירה 404), ‏בזמן ש-Pages ‏מחזיר 308 — ‏בדיוק הכתובת שעומדת להיות מודבקת
      ‏לפאנל של זדרמה. ‏תוקן: `matchWebhookProvider()` (`src/lib/ingest/types.ts`, TDD)
      ‏— רג'קס עם `\/?` ‏אופציונלי, ‏נבדק ‏עם/בלי סלאש, ‏עם סגמנט-נוסף (‏path-traversal),
      ‏ובלי סגמנט בכלל. ‏שורת-שער חדשה ב-`gate-ingest §3`.
    - **‏חוב שנרשם ‏ולא תוקן ‏(‏כהוראה מפורשת)**: ‏ממצא 5 (‏לוגי ה-Worker דרך
      `pino/browser.js` ‏ולא ה-transport של הפרויקט — ‏אותה קריאה מייצרת שתי צורות-לוג
      ‏שונות) ‏וממצא 6 (`YEMOT_DEFAULT_LIMIT=500` ‏בלי `offset` — ‏תקרה קשיחה, ‏עכשיו
      ‏מול קרון אוטומטי כל 5 ‏דקות). ‏שניהם דורשים החלטת-עיצוב (‏לא רק קוד) ‏ונשארים
      ‏לסלייס הבא. ‏דוח מלא:
      `reports/InboxSMS/ingest-worker-avigail-diff.md`.

    ‏נמדד סוף-לסוף אחרי כל התיקונים: `npm run check` 0/0 · `tsc -p workers/ingest` 0 ·
    `test:unit` 137/137 (‏מ-119) · `build` ‏ירוק · `gate-ingest` **33 ‏שורות PASS** (‏מ-27,
    +6 ‏חדשות: IP-שגוי, סלאש-סופי בסעיף 3, ‏ו-4 ‏שורות בסעיף 10 החדש — ‏IP-אמיתי, IP-שגוי,
    scheduled-מאדים, ‏רישום-נעלם) · `gate-utc` PASS · `gate-m2m-api` PASS · `gate-dedup` PASS.
    ‏שני השרתים הורמו, ‏נבדקו, ‏ירדו נקי (‏killtree — עץ-תהליכים שלם, ‏לא רק הפורט), ‏והורמו
    ‏מחדש לוודא שההפעלה עצמה נקייה; ‏אומת שאין יתומים ‏ו-`~/.config/.wrangler/registry/`
    ‏ריק בסיום.
   ‏אינו ניתן לתיקון מתוך קוד הסלייס.
