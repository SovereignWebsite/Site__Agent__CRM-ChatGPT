#!/usr/bin/env bash
# Reuse the original tests with the revised exercises in a disposable workspace.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
boundary=$here/../round-138/boundary.mjs
[[ $(git hash-object "$boundary") == 57bbb1e74244b3f6c3497d88260bda60f0b89dac ]]
sourceFile=$here/../round-137/overlap.mjs
retryFile=$here/../round-136/retry.mjs
[[ $(git hash-object "$retryFile") == fd1c2bcf0095f43cb47cf912b074f74960a1d670 ]]
[[ $(git hash-object "$sourceFile") == dedcd649c4fb893c9891fb5b2a0e5e4faf7e3442 ]]
scratch=$(mktemp -d "$PWD/overlap.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
ln -s "$PWD/round142" "$scratch/round137"
ln -s "$PWD/round142" "$scratch/round136"
ln -s "$PWD/round142" "$scratch/round138"
cp "$sourceFile" "$scratch/overlap.mjs"
cp "$retryFile" "$scratch/retry.mjs"
cd "$scratch"
patch --batch --forward --fuzz=0 -p1 <"$here/expectations.patch"
if [[ ${1:-} != --control ]]; then node "$boundary" "$@"; fi
node overlap.mjs "$@"
node retry.mjs "$@"
