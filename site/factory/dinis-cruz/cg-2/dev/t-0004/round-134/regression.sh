#!/usr/bin/env bash
# Reuse the rotation, height, zoom and focus checks on newly generated copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d ./round134/test.XXXXXXXX)
cp "$here/../round-132/resize.mjs" "$tmp/run.mjs"
(cd "$tmp" && patch --batch --forward --fuzz=0 -p1 <"$here/../round-133/replay.patch")
[[ $(git hash-object "$tmp/run.mjs") == 9253c99e699e3b126c30c6a4a757a562fa512716 ]]
sed 's/round133/round134/g; s/round132/round133/g' "$tmp/run.mjs" >"$tmp/current.mjs"
node "$tmp/current.mjs" "$@"
