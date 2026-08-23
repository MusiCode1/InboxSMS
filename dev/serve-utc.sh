#!/usr/bin/env bash
# ‏הרמה/‏כיבוי של שרת הפיתוח לסלייс utc-timestamps.
#
# ‏למה סקריפט ‏ולא גוש-הדבקה בבריף: ‏גוש-ההדבקה הקודם היה `echo`-‏בלבד בשומרים,
# ‏המשיך לרוץ אחריהם, ‏קצר PID **‏זר** ‏ומסר אותו ל-`kill`, ‏ו-`until curl` ‏שלו היה
# ‏אינסופי כשאין מאזין. ‏זה קרה **‏בפועל** (‏אביגיל r3 ‏ממצא 1, r4 ‏ממצא 1).
#
#   dev/serve-utc.sh up      — ‏בוחר שני פורטים פנויים, ‏מרים (‏או מזהה ששלך כבר חי)
#   dev/serve-utc.sh env     — ‏מדפיס שורות `export` ‏ל-shell ‏חדש: `eval "$(dev/serve-utc.sh env)"`
#   dev/serve-utc.sh down    — ‏הורג **‏רק** PID ‏שה-cwd ‏שלו הוא התיקייה הזאת
#   dev/serve-utc.sh status  — ‏מי מאזין על הפורטים שנבחרו
#
# 🔴 ‏לעולם אינו הורג תהליך שאינו שלו. ‏מאזין זר ⇒ ‏יציאה 1 ‏עם הודעה.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 1
ME="$(pwd -P)"
POOL=(5274 5277 5278 5279 5280 5281 5282)
PORTFILE=/tmp/utc-ports

listeners(){ ss -ltnpH "sport = :$1" 2>/dev/null | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u; }
cwd_of(){ readlink -f "/proc/$1/cwd" 2>/dev/null || echo '?'; }
mine(){    for p in $(listeners "$1"); do [ "$(cwd_of "$p")" = "$ME" ] && echo "$p"; done; }
foreign(){ for p in $(listeners "$1"); do [ "$(cwd_of "$p")" = "$ME" ] || echo "$p"; done; }

read_ports(){ [ -f "$PORTFILE" ] && { GATE_PORT=$(sed -n 1p "$PORTFILE"); GATE_PORT2=$(sed -n 2p "$PORTFILE"); }; }

pick_ports(){
    local free=()
    for p in "${POOL[@]}"; do
        # ‏פורט שכבר תפוס **‏על ידינו** ‏הוא מועמד לגיטימי — ‏שימוש חוזר, ‏לא שרת שני.
        if [ -z "$(listeners "$p")" ] || [ -n "$(mine "$p")" ]; then free+=("$p"); fi
        [ ${#free[@]} -eq 2 ] && break
    done
    if [ ${#free[@]} -lt 2 ]; then
        echo "🔴 ‏אין שני פורטים פנויים במאגר (${POOL[*]}) — ‏עצור ‏ודווח (§7). ‏אל תהרוג תהליך זר." >&2
        return 1
    fi
    GATE_PORT="${free[0]}"; GATE_PORT2="${free[1]}"
    printf '%s\n%s\n' "$GATE_PORT" "$GATE_PORT2" > "$PORTFILE"
}

case "${1:-}" in
up)
    pick_ports || exit 1
    LOG="/tmp/utc-dev-$GATE_PORT.log"
    if [ -n "$(foreign "$GATE_PORT")" ]; then
        for p in $(foreign "$GATE_PORT"); do echo "🔴 ‏מאזין זר על $GATE_PORT: pid=$p cwd=$(cwd_of "$p")" >&2; done
        echo "‏עצור ‏ודווח (§7). ‏אל תהרוג." >&2; exit 1
    fi
    if [ -z "$(mine "$GATE_PORT")" ]; then
        : > "$LOG"
        NODE_OPTIONS=--dns-result-order=ipv4first \
          npx vite dev --port "$GATE_PORT" --strictPort >> "$LOG" 2>&1 &
        for _ in $(seq 1 40); do ss -ltnH "sport = :$GATE_PORT" | grep -q . && break; sleep 1; done
    else
        echo "‏שרת שלך כבר חי על $GATE_PORT — ‏לא מרים שני." >&2
    fi
    mine "$GATE_PORT" > "/tmp/vite-$GATE_PORT.pids"
    if [ ! -s "/tmp/vite-$GATE_PORT.pids" ]; then
        echo "🔴 ‏אין מאזין **‏שלך** ‏על $GATE_PORT. ‏קרא $LOG" >&2; exit 1
    fi
    if [ -n "$(foreign "$GATE_PORT")" ]; then
        echo "🔴 ‏גם מאזין זר על $GATE_PORT — ‏עצור." >&2; exit 1
    fi
    CODE=000
    for _ in $(seq 1 60); do
        CODE=$(curl -s -o /dev/null -w '%{http_code}' -m 10 "http://localhost:$GATE_PORT/")
        [ "$CODE" = 200 ] && break; sleep 1
    done
    if [ "$CODE" != 200 ]; then echo "🔴 ‏השרת אינו מחזיר 200 (‏קיבלנו $CODE). ‏קרא $LOG" >&2; exit 1; fi
    echo "GATE_PORT=$GATE_PORT GATE_PORT2=$GATE_PORT2 pids=$(tr '\n' ',' < "/tmp/vite-$GATE_PORT.pids") root=200" >&2
    exec "$0" env
    ;;
env)
    read_ports
    if [ -z "${GATE_PORT:-}" ]; then echo "🔴 ‏אין $PORTFILE — ‏הרץ `dev/serve-utc.sh up` ‏קודם." >&2; exit 1; fi
    echo "export GATE_PORT=$GATE_PORT GATE_PORT2=$GATE_PORT2 GATE_LOG=/tmp/utc-dev-$GATE_PORT.log"
    ;;
status)
    read_ports
    for p in "${GATE_PORT:-}" "${GATE_PORT2:-}"; do
        [ -n "$p" ] || continue
        echo "‏פורט $p: ‏שלי=[$(mine "$p" | tr '\n' ' ')] ‏זר=[$(foreign "$p" | tr '\n' ' ')]"
    done
    ;;
down)
    read_ports
    [ -n "${GATE_PORT:-}" ] || { echo "‏אין $PORTFILE — ‏אין מה לכבות." >&2; exit 0; }
    for p in "$GATE_PORT" "$GATE_PORT2"; do
        for pid in $(mine "$p"); do echo "kill $pid (‏פורט $p)" >&2; kill "$pid"; done
    done
    sleep 3
    for p in "$GATE_PORT" "$GATE_PORT2"; do
        if [ -n "$(mine "$p")" ]; then echo "🔴 ‏פורט $p ‏עדיין מוחזק על ידך" >&2
        else echo "‏פורט $p ‏פנוי משלי" >&2; fi
    done
    ;;
*)
    echo "usage: dev/serve-utc.sh {up|env|down|status}" >&2; exit 2 ;;
esac
