#!/usr/bin/env bash
# Repeat the previous touch test on the newly built viewer copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
input=$here/../round-134/swipe.mjs
[[ $(git hash-object "$input") == 63f63b435a52dac15053ba128a92d2c802bb5293 ]]
tmp=$(mktemp -d ./round135/touch.XXXXXXXX)
sed 's/round134/round135/g; s/round133/round134/g' "$input" >"$tmp/swipe.mjs"
node "$tmp/swipe.mjs" "$@"
