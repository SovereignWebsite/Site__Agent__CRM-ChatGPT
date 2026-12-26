#!/usr/bin/env bash
# Run from the disposable parent of a completed round 121 replay.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round121
export SGIT=${SGIT:-$(command -v sgit)}
[[ -x "$SGIT" && "$SGIT" = /* ]] || { echo 'Set SGIT to the absolute CLI path'; exit 1; }
[[ $(git hash-object "$base/local.mjs") == b841eeb5e09e1757b341a2adda219c2a2eef213c ]]
[[ $(git hash-object "$base/practice.mjs") == 47f5ff06cadbf3e704f26160d0bfc70e23bc95c7 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round122
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs,report.html} round122/
cp "$here"/{committed-tasks.mjs,board-read.test.mjs,retry.mjs} round122/
cd round122
patch --batch --forward --fuzz=0 -p1 <"$here/retry.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node local.mjs | tee replay.log
grep '^{' replay.log >results.jsonl
[[ $(grep -c 'changed only' replay.log) == 6 ]]
cmp results.jsonl ../round121/results.jsonl
cmp observations.json ../round121/observations.json
node check.mjs observations.json
