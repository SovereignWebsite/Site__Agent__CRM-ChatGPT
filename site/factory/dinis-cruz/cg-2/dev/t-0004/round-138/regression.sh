#!/usr/bin/env bash
# Reuse the original tests with the revised exercises in a disposable workspace.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
sourceFile=$here/../round-137/overlap.mjs
retryFile=$here/../round-136/retry.mjs
[[ $(git hash-object "$retryFile") == fd1c2bcf0095f43cb47cf912b074f74960a1d670 ]]
[[ $(git hash-object "$sourceFile") == dedcd649c4fb893c9891fb5b2a0e5e4faf7e3442 ]]
scratch=$(mktemp -d "$PWD/overlap.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
ln -s "$PWD/round138" "$scratch/round137"
ln -s "$PWD/round138" "$scratch/round136"
cd "$scratch"
node "$sourceFile" "$@"
node "$retryFile" "$@"
