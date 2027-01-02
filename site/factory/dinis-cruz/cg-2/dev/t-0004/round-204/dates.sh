#!/usr/bin/env bash
# Run after replay.sh on a disposable build with the team adapter.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?Tool checkout}" && pwd)
baseline=$(cd "${2:?Scratch trial build}/round-204" && pwd)
test -f "$baseline/round-203/adapter.mjs"
cmp "$tool/crm/model/crm.mjs" "$baseline/crm/model/crm.mjs"
test "$(git hash-object "$baseline/crm/model/crm.mjs")" = c60f2c97b94a9200894a3fda21d3e7b142473ee1
tmp=$(mktemp -d "$PWD/dates.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$baseline/crm" "$tmp/"
mkdir "$tmp/crm/tests"
cp "$tool/crm/tests/due-dates.test.mjs" "$tmp/crm/tests/"
patch --batch --fuzz=0 -d "$tmp/crm" -p1 <"$here/year.patch"
node --test "$tool/crm/tests/due-dates.test.mjs" "$tmp/crm/tests/due-dates.test.mjs"
node "$tmp/crm/vault-app/build.mjs" vov "$tmp/vov"
node "$here/dates.cjs" "$baseline" "$tmp"
