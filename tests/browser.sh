#!/bin/bash
# Uses the example application in headless Chrome the way visitors do. Needs Node 22 and Chrome.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
port="${PORT:-5615}"
dir="$(mktemp -d)"
server=
# shellcheck disable=SC2329 # the trap below calls it
finish() {
    if [ -n "$server" ]; then
        kill "$server" 2>/dev/null || true
        wait "$server" 2>/dev/null || true
    fi
    # Chrome may still be writing the last of its profile.
    rm -rf "${dir:?}" || true
}
trap finish EXIT

(cd "$root" && blood build app.main -o "$dir/app")
cp -r "$root/app/web" "$dir/web"
(cd "$root" && blood run states.main) > "$dir/web/states.html"
cd "$dir"
export PORT="$port" DB_FILE="$dir/data.db" AUTH_RATE_LIMIT_MAX=200 RATE_LIMIT_MAX=5000 LOG_LEVEL=warn
# The tests take the mail themselves.
export MAIL_PORT="$((port + 1))"
export MAIL_URL="smtp://localhost:$MAIL_PORT" MAIL_FROM="Venra <hello@venra.local>"
export VENRA_ADMIN_EMAIL=admin@venra.local VENRA_ADMIN_PASSWORD=admin12345
./app setup > setup.log
./app > server.log 2>&1 &
server=$!
curl -fs --retry 60 --retry-delay 1 --retry-all-errors "http://127.0.0.1:$port/ready" > /dev/null
node "$root/tests/browser.mjs" "http://127.0.0.1:$port" "$dir/profile" || { cat server.log >&2; exit 1; }
