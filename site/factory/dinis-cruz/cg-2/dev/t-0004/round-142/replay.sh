#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
runner=$here/../round-139/edge.mjs
[[ $(git hash-object "$runner") == 3d20812dc2b3487c8a04fa721fc2b6efe2c73220 ]]
scratch=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
ln -s "$PWD/round142" "$scratch/round139"
cd "$scratch"
node "$runner" --scaled "$@"
node "$runner" "$@"
