#!/usr/bin/env bash
# Start in the disposable parent of a round 119 replay.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round119
export SGIT=${SGIT:-$(command -v sgit)}
[[ -x "$SGIT" && "$SGIT" = /* ]] || { echo 'Set SGIT to the absolute CLI path'; exit 1; }
[[ $(git hash-object "$base/local.mjs") == 21ac697fe6468212a89e74dc8e5ae848a9fd46ac ]]
[[ $(git hash-object "$base/title-preview.mjs") == 7cc735d4838aa416586c75c2ca12a593b6cf86ee ]]
[[ $(git hash-object "$base/check-download.mjs") == 6f9298298e0b82077e2c5b628294e752c4bcdcf6 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round121
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round121/
cp "$here"/{committed-tasks.mjs,committed-tasks.test.mjs,interleave.mjs} "$here/../round-120/report.html" round121/
cd round121
patch --batch --forward --fuzz=0 -p1 <"$here/guard.patch"
node --test *.test.mjs
node interleave.mjs
node practice.mjs
node practice.mjs board
node local.mjs >results.jsonl
cmp results.jsonl ../round119/results.jsonl
cmp observations.json ../round119/observations.json
node check.mjs observations.json
