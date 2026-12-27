#!/usr/bin/env bash
# Start beside round132 and round133. Uses only synthetic inputs.
set -euo pipefail
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi
base=$PWD/round132/dev/regression
[[ $(git hash-object "$base/local.mjs") == a8f8a7146a43c1f59cc71b5ea6ad066ce78674e0 ]]
cd round133/dev
cmp local.mjs "$base/local.mjs"
mkdir regression
cp -R main dev *.mjs host.cjs retry-fixture.cjs "$base"/{trial,reopen.js,prior.js} regression/
cd regression
node --test *.test.mjs
node practice.mjs
node practice.mjs board
if (( $# )); then
  node local.mjs | tee local.log
  [[ $(grep -c '^PASS ' local.log) == 20 ]]
  if [[ -f "$base/report.html" ]]; then
    cp "$base/report.html" .
    node check.mjs observations.json
  fi
  if [[ -f "$base/observations.json" ]]; then cmp observations.json "$base/observations.json"; fi
fi
