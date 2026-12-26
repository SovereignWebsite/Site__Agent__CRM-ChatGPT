#!/usr/bin/env bash
# Use the disposable parent of a completed round 123 build.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round123
[[ $(git hash-object "$base/reopen.js") == 99dcaf98aa87088ed87c8b043a8a7ef2bd05bf2f ]]
[[ $(git hash-object "$base/check-download.mjs") == 6f9298298e0b82077e2c5b628294e752c4bcdcf6 ]]
[[ $(git hash-object "$base/committed-tasks.mjs") == c2b237aca71234f750f7f5ba4594a3fba44d3434 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
if [[ ${1:-} == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi
mkdir round124
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round124/
cp "$here"/{move-cases.mjs,selection.mjs,folder.test.mjs} round124/
cd round124
# Keep an isolated control viewer for the same-name selection sequence.
mkdir control
cp ../round123/practice.html control/
(cd control && node ../selection.mjs --baseline)
patch --batch --forward --fuzz=0 -p1 <"$here/folder.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node selection.mjs "$@"
node split-practice.mjs
(cd split && node ../readback.mjs)
