#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?PR 26 979a3c4}" && pwd)
adapter=$(cd "${2:?Replay directory from viv.sh}/round-204/round-203" && pwd)
echo "0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0  $adapter/adapter.mjs" | sha256sum -c -
echo "a015be0481b9fa73a5e6c1ea9d7aab44389152069419f92c61450952a53bc2ec  $here/../round-206/check.cjs" | sha256sum -c -
cmp "$adapter/crm.mjs" "$tool/crm/model/crm.mjs"
(cd "$tool" && sha256sum -c - <<'SUMS'
9cc8bd421386e381ccbec1694c6db61600b95d31f69116a70c6725dcb5312804  crm/site/app.js
8b430f525c7a8132e19debdd34b278dbc850189931a73e8a0caa14374193b4bd  crm/site/crud.mjs
517a476e8c0ca48106f2499f63bfd740804d7ac37d82a369ca6013ca62abaed3  crm/site/followup.mjs
a727aef00ce53cfccb4fddd73c61a36ddbd6863aa97e5d5d8e7398fa2db90459  crm/site/tasks-board.mjs
58e4a71069f157ab66cd5a5158d88a6aef6c3cc71a7681582fcbcf78a576a3ed  crm/model/crm.mjs
94e5070fb0bebe2df000103b54a999a516fd46f7d4955931f12e7619c4821399  crm/scripts/build-site.mjs
52f9b08e92c0004091a879eb9028aa4e693371beb8ea8cb261062ffef6fa46d5  crm/tests/editor-tags.test.mjs
7435711cb2c97ec156afbebce5d676b3c2d052de9757a955d76f0c59e35193a1  crm/tests/lib/fake-vault-service.cjs
SUMS
)
tmp=$(mktemp -d "$PWD/comment-review.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$tool/crm" "$tmp/"
cp "$here/../round-206/check.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
patch --batch --fuzz=0 -d "$tmp/crm" -p1 <"$here/comments.patch"
cp "$here/call.test.mjs" "$tmp/crm/tests/"
for tree in "$tool" "$tmp"; do
  node --test "$tree"/crm/tests/{due-dates,tasks,tasks-board,crud-pages,crud-comments,task-evidence,task-proposal-path,task-tools,task-deadline-edit,editor-tags,followup}.test.mjs
  node "$tree/crm/tests/browser-kanban-deadlines.cjs"
done
node --test "$tmp/crm/tests/call.test.mjs"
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
