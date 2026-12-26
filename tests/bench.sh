#!/bin/bash
# Measures one running server. Usage: tests/bench.sh <url> <pid> [admin-password]
# Start the server with RATE_LIMIT_MAX and AUTH_RATE_LIMIT_MAX raised, or it answers 429.
U=$1; PID=$2; J=$(mktemp); PASS=${3:-admin12345}; T=${SECONDS_EACH:-4}
say() { printf '%-26s %s\n' "$1" "$2"; }
rss() { awk '/VmRSS/{printf "%.1f MB", $2/1024}' /proc/"$PID"/status; }
call() { local C; C=$(awk '$6=="csrf_token"{print $7}' "$J"); curl -s -b "$J" -c "$J" -X "$1" "$U$2" -H "X-CSRF-Token: $C" -H 'Content-Type: application/json' ${3:+-d "$3"}; }
load() { wrk -t4 -c"${C:-64}" -d"${T}s" --latency "${@:2}" 2>/dev/null | awk -v n="$1" '/Requests\/sec/{r=$2}/50%/{a=$2}/99%/{b=$2}/Non-2xx/{e=" NOT OK: "$NF}/Socket errors/{e=e" "$0}END{printf "%-26s %9.0f req/s   p50 %-8s p99 %s%s\n",n,r,a,b,e}'; }
say "memory at rest" "$(rss)"
call GET /api/auth/csrf > /dev/null
sed -i 's/TRUE\t\([0-9]*\)\t\(csrf\|auth\)/FALSE\t\1\t\2/' "$J"
call POST /api/auth/login "{\"email\":\"admin@venra.local\",\"password\":\"$PASS\"}" > /dev/null
sed -i -E 's/\t(TRUE|FALSE)\t([0-9]+)\t(csrf_token|auth_id)/\tFALSE\t\2\t\3/' "$J"
call POST /api/auth/change-password "{\"current_password\":\"$PASS\",\"new_password\":\"rahasia123\"}" > /dev/null
sed -i -E 's/\t(TRUE|FALSE)\t([0-9]+)\t(csrf_token|auth_id)/\tFALSE\t\2\t\3/' "$J"
for i in $(seq 100); do call POST /api/users "{\"name\":\"User $i\",\"email\":\"u$i@venra.local\",\"password\":\"password$i\"}" > /dev/null; done
K="Cookie: csrf_token=$(awk '$6=="csrf_token"{print $7}' "$J"); auth_id=$(awk '$6=="auth_id"{print $7}' "$J")"
load "health" "$U/health"
load "home page" "$U/"
load "signed-in account" -H "$K" "$U/api/auth/me"
load "10 of 101 users" -H "$K" "$U/api/users?limit=10"
load "activity, 20 rows" -H "$K" "$U/api/activity"
cat > "$J.lua" <<L
wrk.method="POST"
wrk.headers["Content-Type"]="application/json"
wrk.headers["Cookie"]="csrf_token=$(awk '$6=="csrf_token"{print $7}' "$J")"
wrk.headers["X-CSRF-Token"]="$(awk '$6=="csrf_token"{print $7}' "$J")"
wrk.body='{"email":"admin@venra.local","password":"rahasia123"}'
L
C=16 load "sign in" -s "$J.lua" "$U/api/auth/login"
say "memory after load" "$(rss)"
say "still ready" "$(curl -s "$U/ready")"
rm -f "$J" "$J.lua"
