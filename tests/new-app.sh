#!/bin/bash
# Starts an application with the venra command on the current commit, then checks, tests and runs it.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
port="${PORT:-5614}"
dir="$(mktemp -d)"
server=
# shellcheck disable=SC2329 # the trap below calls it
finish() {
    if [ -n "$server" ]; then kill "$server" 2>/dev/null || true; fi
    rm -rf "${dir:?}"
}
trap finish EXIT
# A hook's git variables would point the fetch below at the wrong repository.
while read -r name; do unset "$name"; done < <(git rev-parse --local-env-vars)
# The framework finds its own view package in the same local repository.
export BLOOD_PKG_ALLOW_LOCAL=1
commit="$(git -C "$root" rev-parse HEAD)"

cd "$root"
blood build cli.main.main -o "$dir/venra"
cd "$dir"
./venra new shop --framework "file://$root@$commit"
cd shop
../venra make accounts
../venra make feature notes
../venra make feature stock-items name note:notes keeper:users:optional price:number status:draft/ready active:yes-no due-date:date \
    contact:email:optional notes:long:optional amount:number:optional grade:a/b:optional ends:date:optional
# Two pictures next to a field that needs a value.
../venra make feature products name photo:image price:number label:image
if ../venra make accounts 2>/dev/null; then echo "The pages for accounts were overwritten" >&2; exit 1; fi
if ../venra make feature notes 2>/dev/null; then echo "An existing feature was overwritten" >&2; exit 1; fi
# An item of an item of another feature.
../venra make feature counts title stock-item:stock-items
../venra views --check
blood check
blood test
blood build app.main -o shop
./shop setup
./shop doctor
PORT="$port" ./shop > server.log 2>&1 &
server=$!
for _ in $(seq 50); do
    if curl -fs "http://127.0.0.1:$port/ready" > /dev/null; then
        [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/api/notes")" = 401 ]
        [ "$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://127.0.0.1:$port/notes")" = "303 http://127.0.0.1:$port/sign-in?next=%2Fnotes" ]
        grep -q '<title>Sign in - Shop</title>' <<< "$(curl -fs "http://127.0.0.1:$port/sign-in")"
        for file in venra.js style.css; do
            tag="$(curl -fs -o /dev/null -w '%header{etag}' "http://127.0.0.1:$port/$file")"
            [ "$(curl -s -o /dev/null -w '%{http_code}' -H "If-None-Match: $tag" "http://127.0.0.1:$port/$file")" = 304 ]
        done
        echo "ok: a new application works"
        exit 0
    fi
    sleep 0.2
done
cat server.log >&2
exit 1
