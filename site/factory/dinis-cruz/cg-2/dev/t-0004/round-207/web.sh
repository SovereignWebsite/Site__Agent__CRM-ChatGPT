#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?PR 26 dd7c167}" && pwd)
adapter=$(cd "${2:?Replay directory from viv.sh}/round-204/round-203" && pwd)
echo "0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0  $adapter/adapter.mjs" | sha256sum -c -
echo "a015be0481b9fa73a5e6c1ea9d7aab44389152069419f92c61450952a53bc2ec  $here/../round-206/check.cjs" | sha256sum -c -
cmp "$adapter/crm.mjs" "$tool/crm/model/crm.mjs"
(cd "$tool" && sha256sum -c - <<'SUMS'
aa8334bff589f92864ab2cf679d791c812d2191aea4096ad40915fef8185edd7  crm/site/app.js
d109353f9a9e8df075f51a92e2060077e8f3686488a62ffb09d7db00eeb21813  crm/site/crud.mjs
a727aef00ce53cfccb4fddd73c61a36ddbd6863aa97e5d5d8e7398fa2db90459  crm/site/tasks-board.mjs
58e4a71069f157ab66cd5a5158d88a6aef6c3cc71a7681582fcbcf78a576a3ed  crm/model/crm.mjs
94e5070fb0bebe2df000103b54a999a516fd46f7d4955931f12e7619c4821399  crm/scripts/build-site.mjs
332680d2d449e1b959bd372cd9faf19d6f427a637e1a94ac4330f9d57bccade3  crm/tests/task-deadline-edit.test.mjs
7435711cb2c97ec156afbebce5d676b3c2d052de9757a955d76f0c59e35193a1  crm/tests/lib/fake-vault-service.cjs
SUMS
)
tmp=$(mktemp -d "$PWD/web-review.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$tool/crm" "$tmp/"
cp "$here/../round-206/check.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
patch --batch --fuzz=0 -d "$tmp/crm" -p1 <"$here/tags.patch"
cp "$here/tags.test.mjs" "$tmp/crm/tests/"
for tree in "$tool" "$tmp"; do
  node --test "$tree"/crm/tests/{due-dates,tasks,tasks-board,crud-pages,crud-comments,task-evidence,task-proposal-path,task-tools,task-deadline-edit}.test.mjs
  node "$tree/crm/tests/browser-kanban-deadlines.cjs"
done
node --test "$tmp/crm/tests/tags.test.mjs"
node "$tool/crm/scripts/build-site.mjs" "$tmp/web"
node "$tmp/crm/scripts/build-site.mjs" "$tmp/fixed"
pids=()
for root in crm board; do
  node "$tmp/check.cjs" "$tool" "$adapter" "$tmp/web" "$tmp/fixed" "$root" &
  pids+=("$!")
done
result=0
for pid in "${pids[@]}"; do wait "$pid" || result=1; done
exit "$result"
