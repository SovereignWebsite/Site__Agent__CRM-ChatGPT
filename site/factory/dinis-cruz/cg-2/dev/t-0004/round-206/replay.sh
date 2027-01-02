#!/usr/bin/env bash
# Run from scratch after the round 204 trial using PR 26 as CURRENT.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?PR 26 checkout}" && pwd)
adapter=$(cd "${2:?Trial build}/round-204/round-203" && pwd)
(cd "$adapter" && sha256sum -c - <<'SUMS'
0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0  adapter.mjs
a580394afde2ad2a7e5283e4598492092c0ea728570e6d288025178ba8c27334  example.mjs
ba497a16c328e6610f93202e501080a53f989fda85566fdfe085878ce1ed948d  fixture.mjs
131f60920dc47f3c15fb75204c95b646d68842be4908ddcb45363c8e8d23346e  review-copy.mjs
ab97f252e9069bcb5d3a2343a4dbf68b451e384476aa3bcf0b69498434c45b32  verify-read.mjs
9459363c566f31092728910231296e4a968186c6339dc90bb1baaad3dd2816a6  crm.mjs
SUMS
)
(cd "$tool" && sha256sum -c - <<'SUMS'
032cf3a6251c31477b6cbf31b646b50b0acc9f246d3f8c25ca94aea43fe27fd8  crm/site/app.js
8f4aeafd7492c9d109e9a28c3f0cf620c6ea524ef85ff03b86396085749681fd  crm/site/tasks-board.mjs
8cdbab5fb4a0e736cc59bee8a69e7616c827dc86af28cab98c92eacae2324d03  crm/site/style.css
309f225ff9d952db81af5a934da93a4571877b210806fe00755608d826d090d4  crm/site/crud.mjs
94e5070fb0bebe2df000103b54a999a516fd46f7d4955931f12e7619c4821399  crm/scripts/build-site.mjs
04376630224ebd1c065d83d2512ea524f1923d0ab5a734b846c84a3fe2b7376e  crm/tests/browser-kanban-deadlines.cjs
7435711cb2c97ec156afbebce5d676b3c2d052de9757a955d76f0c59e35193a1  crm/tests/lib/fake-vault-service.cjs
9459363c566f31092728910231296e4a968186c6339dc90bb1baaad3dd2816a6  crm/model/crm.mjs
SUMS
)
tmp=$(mktemp -d "$PWD/detail.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$tool/crm" "$tmp/"
patch --batch --fuzz=0 -d "$tmp/crm" -p1 <"$here/detail.patch"
cp "$here/portable.test.mjs" "$tmp/crm/tests/"
for tree in "$tool" "$tmp"; do
  node --test "$tree"/crm/tests/{due-dates,tasks,tasks-board,crud-pages,crud-comments,task-evidence,task-proposal-path,task-tools}.test.mjs
  node "$tree/crm/tests/browser-kanban-deadlines.cjs"
done
node --test "$tmp/crm/tests/portable.test.mjs"
node "$tool/crm/scripts/build-site.mjs" "$tmp/web"
node "$tmp/crm/scripts/build-site.mjs" "$tmp/fixed"
pids=()
for root in crm board; do
  node "$here/check.cjs" "$tool" "$adapter" "$tmp/web" "$tmp/fixed" "$root" &
  pids+=("$!")
done
result=0
for pid in "${pids[@]}"; do wait "$pid" || result=1; done
exit "$result"
