#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?PR 26 2ef06e2}" && pwd)
main=$(cd "${3:?Tool dev 6913038}" && pwd)
adapter=$(cd "${2:?Replay directory from viv.sh}/round-204/round-203" && pwd)
echo "0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0  $adapter/adapter.mjs" | sha256sum -c -
echo "a015be0481b9fa73a5e6c1ea9d7aab44389152069419f92c61450952a53bc2ec  $here/../round-206/check.cjs" | sha256sum -c -
cmp "$adapter/crm.mjs" "$tool/crm/model/crm.mjs"
(cd "$tool" && sha256sum -c - <<'SUMS'
e0e7cf0085a02832a82a3ef4587aac3ad6df9cdcd44680b7135040dae3d058fb  crm/site/app.js
4f2141b736c2e4716585dc76d981bef55610ec1ba90e34f1ffc6497572c50f8a  crm/site/crud.mjs
3fa6aa59396221a1fa0a616f198003f5a22f649fd2950b0405207e5c1581cf8d  crm/site/followup.mjs
a727aef00ce53cfccb4fddd73c61a36ddbd6863aa97e5d5d8e7398fa2db90459  crm/site/tasks-board.mjs
97d3cb7d17a28b9d0b3fa51a69eb0b7baa0a8030a6fccda40329223769d3f9c9  crm/model/crm.mjs
94e5070fb0bebe2df000103b54a999a516fd46f7d4955931f12e7619c4821399  crm/scripts/build-site.mjs
52f9b08e92c0004091a879eb9028aa4e693371beb8ea8cb261062ffef6fa46d5  crm/tests/editor-tags.test.mjs
7435711cb2c97ec156afbebce5d676b3c2d052de9757a955d76f0c59e35193a1  crm/tests/lib/fake-vault-service.cjs
6e813d0ec2705fca7f20d12b99f3f1051336fc3d8a44a3997b5885274e92d1f5  crm/tests/comment-editor.test.mjs
e955bfd62cefa1a9ac22448654fccf9a542283cb7a5b64dea9b5a5def1a86b3b  crm/tests/lib/go.cjs
SUMS
)
(cd "$main" && sha256sum -c - <<'SUMS'
032cf3a6251c31477b6cbf31b646b50b0acc9f246d3f8c25ca94aea43fe27fd8  crm/site/app.js
309f225ff9d952db81af5a934da93a4571877b210806fe00755608d826d090d4  crm/site/crud.mjs
517a476e8c0ca48106f2499f63bfd740804d7ac37d82a369ca6013ca62abaed3  crm/site/followup.mjs
824767ad87428629c14cb36afba3b0ff8f6d10fe9ac882de06739e0a0c9f4b4f  crm/site/tasks-board.mjs
9459363c566f31092728910231296e4a968186c6339dc90bb1baaad3dd2816a6  crm/model/crm.mjs
94e5070fb0bebe2df000103b54a999a516fd46f7d4955931f12e7619c4821399  crm/scripts/build-site.mjs
7435711cb2c97ec156afbebce5d676b3c2d052de9757a955d76f0c59e35193a1  crm/tests/lib/fake-vault-service.cjs
SUMS
)
tmp=$(mktemp -d "$PWD/comment-review.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$tool/crm" "$tmp/"
cp "$here/../round-206/check.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
patch --batch --fuzz=0 -d "$tmp/crm" -p1 <"$here/times.patch"
cp "$here/times.test.mjs" "$tmp/crm/tests/"
for tree in "$tool" "$tmp"; do
  node --test "$tree"/crm/tests/{due-dates,tasks,tasks-board,crud-pages,crud-comments,task-evidence,task-proposal-path,task-tools,task-deadline-edit,editor-tags,followup,comment-editor}.test.mjs
  node "$tree/crm/tests/browser-kanban-deadlines.cjs"
done
node --test "$tmp/crm/tests/times.test.mjs"
node "$tool/crm/scripts/build-site.mjs" "$tmp/web"
node "$tmp/crm/scripts/build-site.mjs" "$tmp/fixed"
node "$main/crm/scripts/build-site.mjs" "$tmp/main"
pids=()
for root in crm board; do
  for width in 390 1366; do
    node "$tmp/check.cjs" "$tool" "$adapter" "$tmp/web" "$tmp/main" "$root" "$tmp/fixed" "$width" &
    pids+=("$!")
  done
done
result=0
for pid in "${pids[@]}"; do wait "$pid" || result=1; done
exit "$result"
