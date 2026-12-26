#!/usr/bin/env bash
# Use an empty disposable parent or an existing round 118 replay directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round118
export SGIT=${SGIT:-$(command -v sgit)}
[[ -x "$SGIT" && "$SGIT" = /* ]] || { echo 'Set SGIT to the absolute path of the local CLI'; exit 1; }
if [[ ! -d $base ]]; then bash "$here/../round-118/replay.sh"; fi
[[ $(git hash-object "$base/local.mjs") == 5a37fbbecea92987a2f9736d3f4b1b0df5e0cb3d ]]
[[ $(git hash-object "$base/readback-state.mjs") == 45ec7f692c90d421a8d0ebbfe8b60b44035e587a ]]
mkdir round119
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round119/
cp "$here"/{report.html,check.mjs} round119/
cd round119
patch --batch --forward --fuzz=0 -p1 <"$here/capture.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node local.mjs >results.jsonl
cmp results.jsonl ../round118/results.jsonl
node check.mjs observations.json
