#!/usr/bin/env bash
# Reuse a disposable combined viewer, or build it from the round 111 inputs.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ ! -d round111/combined/round110-base ]]; then
  bash "$here/../round-111/build.sh"
fi
mkdir round112
cp -R round111/combined/round110-base/{dev,trial,copies.mjs,retry-fixture.cjs,title-preview.mjs,run-visible.mjs} round112/
cp "$here"/{question.js,rotate.mjs} round112/
cd round112
node rotate.mjs
for mode in original revised delayed; do
  node run-rotate.mjs focus "$mode" >"$mode.jsonl"
  echo "$mode complete"
done
node "$here/report.mjs"
