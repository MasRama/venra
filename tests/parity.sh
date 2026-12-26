#!/bin/bash
# Runs the original Nara and the example application side by side and compares their answers.
# Usage: tests/parity.sh <folder of the original Nara, installed and built>
# Build the example's frontend first: npm --prefix app/frontend run build
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
original="$(cd "$1" && pwd)"
dir="$(mktemp -d)"
servers=()
stop() {
    for pid in "${servers[@]}"; do kill "$pid" 2>/dev/null || true; done
    for pid in "${servers[@]}"; do wait "$pid" 2>/dev/null || true; done
    servers=()
}
trap 'stop; rm -rf "${dir:?}"' EXIT

(cd "$root" && blood pkg fetch && blood build app.main -o "$dir/app")
export RATE_LIMIT_MAX=5000 AUTH_RATE_LIMIT_MAX=60 LOG_LEVEL=error APP_URL=http://localhost:5611
export NARA_ADMIN_EMAIL=admin@venra.local
# The original also answers on IPv6, where it would record another address for the same visitor.
export HOST=127.0.0.1

compare() {
    local mode="$1" work="$dir/$1" file
    mkdir -p "$work/node" "$work/blood"
    for file in build public node_modules package.json src scripts tsconfig.json; do ln -s "$original/$file" "$work/node/$file"; done
    ln -s "$root/app/web" "$work/blood/web"

    cd "$work/node"
    export DB_FILE="$work/node/data.db"
    NODE_ENV=development npx tsx scripts/setup.ts > setup.log
    NODE_ENV="$mode" PORT=5611 node build/server.js > server.log 2>&1 &
    servers+=("$!")

    cd "$work/blood"
    export DB_FILE="$work/blood/data.db"
    NODE_ENV=development "$dir/app" setup > setup.log
    NODE_ENV="$mode" PORT=5612 "$dir/app" > server.log 2>&1 &
    servers+=("$!")

    for port in 5611 5612; do
        curl -fs --retry 60 --retry-delay 1 --retry-all-errors "http://localhost:$port/ready" > /dev/null
    done
    echo "$mode:"
    node "$root/tests/parity.mjs" http://localhost:5611 http://localhost:5612
    stop
}

LIMITS=1 compare development
compare production
