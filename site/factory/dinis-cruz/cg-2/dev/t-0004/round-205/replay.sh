#!/usr/bin/env bash
# Run after round 204 on a disposable build with the team adapter.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?Tool checkout}" && pwd)
baseline=$(cd "${2:?Scratch trial build}/round-204" && pwd)
test -f "$baseline/round-203/adapter.mjs"
cmp "$tool/crm/model/crm.mjs" "$baseline/crm/model/crm.mjs"
test "$(git hash-object "$baseline/crm/model/crm.mjs")" = c60f2c97b94a9200894a3fda21d3e7b142473ee1
tmp=$(mktemp -d "$PWD/ordering.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
for mode in year ordered; do
  dir="$tmp/$mode"
  mkdir "$dir"
  cp -R "$baseline/crm" "$dir/"
  mkdir "$dir/crm/tests"
  cp "$tool/crm/site/tasks-board.mjs" "$dir/crm/site/"
  cp "$tool/crm/tests/"{due-dates,tasks,tasks-board}.test.mjs "$dir/crm/tests/"
  patch --batch --fuzz=0 -d "$dir/crm" -p1 <"$here/../round-204/year.patch"
  if [[ $mode == ordered ]]; then
    patch --batch --fuzz=0 -d "$dir/crm" -p1 <"$here/order.patch"
  fi
  node "$dir/crm/vault-app/build.mjs" vov "$dir/vov"
done
cp "$here/order.test.mjs" "$tmp/ordered/crm/tests/"
node --test "$tool/crm/tests/"{due-dates,tasks,tasks-board}.test.mjs "$tmp"/{year,ordered}/crm/tests/*.test.mjs
node "$here/check.cjs" "$baseline" "$tmp/year" "$tmp/ordered"
