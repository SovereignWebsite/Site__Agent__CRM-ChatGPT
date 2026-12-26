#!/usr/bin/env bash
# Use the disposable parent of a completed round 124 build.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round124
[[ $(git hash-object "$base/reopen.js") == c2f6237d7288f9dfca1a35566d7af1c6bd209f0c ]]
[[ $(git hash-object "$base/check-download.mjs") == 1911adc89a6256fe0e44c88ebeeb88dc67a36003 ]]
[[ $(git hash-object "$base/committed-tasks.mjs") == c2b237aca71234f750f7f5ba4594a3fba44d3434 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
if [[ ${1:-} == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi
mkdir round125
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round125/
cp "$here"/{rapid.mjs,chooser.mjs} round125/
cd round125
mkdir control
cp -R ../round124/split control/
(cd control && node ../rapid.mjs --baseline)
patch --batch --forward --fuzz=0 -p1 <"$here/cancel.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node split-practice.mjs
node rapid.mjs
(cd split && node ../readback.mjs)
node selection.mjs "$@"
