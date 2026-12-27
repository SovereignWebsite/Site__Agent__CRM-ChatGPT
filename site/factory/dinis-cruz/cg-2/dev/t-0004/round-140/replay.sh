#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
runner=$here/../round-139/edge.mjs
[[ $(git hash-object "$runner") == 3d20812dc2b3487c8a04fa721fc2b6efe2c73220 ]]
overlap=$here/../round-137/overlap.mjs
[[ $(git hash-object "$overlap") == dedcd649c4fb893c9891fb5b2a0e5e4faf7e3442 ]]
scratch=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
ln -s "$PWD/round140" "$scratch/round139"
ln -s "$PWD/round140" "$scratch/round137"
cd "$scratch"
node "$runner" --scaled "$@"
node "$runner" "$@"
node "$overlap" "$@"
