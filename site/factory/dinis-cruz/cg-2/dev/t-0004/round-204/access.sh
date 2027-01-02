#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Scratch build}/round-204/round-203"
cp "$here/../round-203/browser.cjs" access.cjs
patch --batch --fuzz=0 -p1 <"$here/access.patch"
node access.cjs
