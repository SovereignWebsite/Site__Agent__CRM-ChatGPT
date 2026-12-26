#!/usr/bin/env bash
# Run from the disposable parent of a completed round 122 build.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round122
export SGIT=${SGIT:-$(command -v sgit)}
[[ -x "$SGIT" && "$SGIT" = /* ]] || { echo 'Set SGIT to the absolute CLI path'; exit 1; }
[[ $(git hash-object "$base/local.mjs") == 6f101044d413eb0c44d1a656a2e9f4c1b4bfb017 ]]
[[ $(git hash-object "$base/retry.mjs") == ff29caee651b91d136b1987af4eb66c0fbd34120 ]]
[[ $(git hash-object "$base/committed-tasks.mjs") == c2b237aca71234f750f7f5ba4594a3fba44d3434 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round123
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs,report.html} round123/
cp "$here"/{split-fixture.mjs,split.test.mjs} round123/
cd round123
patch --batch --forward --fuzz=0 -p1 <"$here/split.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node local.mjs | tee replay.log
grep '^{' replay.log >results.jsonl
for root in crm board; do
  [[ $(grep -Fc "new draft at $root/tasks/t-0042.json" replay.log) == 3 ]]
done
cmp results.jsonl ../round122/results.jsonl
cmp observations.json ../round122/observations.json
node check.mjs observations.json
