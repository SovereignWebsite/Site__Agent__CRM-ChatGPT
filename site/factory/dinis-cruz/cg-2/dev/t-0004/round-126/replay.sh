#!/usr/bin/env bash
# Run from the disposable parent of the round 125 walkthrough.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round125
[[ $(git hash-object "$base/reopen.js") == 0fbefd16fdb507e219bab9bdd7c23a66c6a4af5d ]]
[[ $(git hash-object "$base/selection.mjs") == 1bd5db881b446b5cd950cd9dd39c4d3db5a5a376 ]]
[[ $(git hash-object "$base/move-cases.mjs") == 0033072350e39b0e0f3c1d437495cf4fd4b0a85b ]]
[[ $(git hash-object "$base/retry-fixture.cjs") == 37bbdb62ef1604b642e0e027d2e334f30bd29055 ]]
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi
mkdir round126
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round126/
cp "$here/dismissal.mjs" round126/
cd round126
patch --batch --forward --fuzz=0 -p1 <"$here/selection.mjs.patch"
mkdir control
cp ../round125/practice.html control/
(cd control && node ../selection.mjs --control)
patch --batch --forward --fuzz=0 -p1 <"$here/reopen.js.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node split-practice.mjs
node selection.mjs "$@"
node rapid.mjs
(cd split && node ../readback.mjs)
