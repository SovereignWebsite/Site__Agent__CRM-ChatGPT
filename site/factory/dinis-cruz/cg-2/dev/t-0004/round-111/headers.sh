#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
for build in base combined; do
  (
    cd "round111/$build/round110-base"
    cp "$here/header.mjs" .
    node header.mjs
    node run-header.mjs focus "$build" >"../../$build.jsonl"
  )
done
node "$here/report.mjs"
