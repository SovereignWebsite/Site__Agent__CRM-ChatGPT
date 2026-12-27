#!/usr/bin/env bash
# Reuse the previous linked and fallback replay in a fresh directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
input=$here/../round-132/resize.mjs
[[ $(git hash-object "$input") == 926e65d9e980a760daa0ff7dd5fdc2162c8186ca ]]
tmp=$(mktemp -d ./round133/test.XXXXXXXX)
cp "$input" "$tmp/run.mjs"
(cd "$tmp" && patch --batch --forward --fuzz=0 -p1 <"$here/replay.patch")
node "$tmp/run.mjs" "$@"
