#!/usr/bin/env bash
# Start outside a real vault. All SGit writes go into new temporary directories.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round117/after
export SGIT=${SGIT:-$(command -v sgit)}
[[ -x "$SGIT" && "$SGIT" = /* ]] || { echo 'Set SGIT to the absolute path of the local CLI'; exit 1; }
if [[ ! -d $base ]]; then bash "$here/../round-117/replay.sh"; fi
[[ $(git hash-object "$base/reopen.js") == 99dcaf98aa87088ed87c8b043a8a7ef2bd05bf2f ]]
[[ $(git hash-object "$base/practice.mjs") == 47f5ff06cadbf3e704f26160d0bfc70e23bc95c7 ]]
[[ $(git hash-object "$base/check-download.mjs") == 6f9298298e0b82077e2c5b628294e752c4bcdcf6 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round118
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round118/
cp "$here"/{local.mjs,state.test.mjs,readback-state.mjs} round118/
cd round118
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node local.mjs | tee results.jsonl
[[ $(wc -l < results.jsonl) == 10 ]]
