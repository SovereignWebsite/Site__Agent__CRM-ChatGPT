#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/ownership.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-149" && sha256sum -c <<'HASH'
35116e37ad0da271ca16a7ae631d4ba5cc2f74a125216e75d0a9f0c6c2b48889  run.sh
7a0a6a92f92013b785437fd07bf165eb890f0f0d46fb96dea35caf2bf26d5865  check.mjs
f2ae8095ef01bf75b7eae7f0322167094234579b2c1d39666e1cfe5ebe24e56e  navigation.patch
0fc56eb3e6fe8bd1d3761b655ca09da4cb16bc5e476da77a69e9d0b716a7adbd  recovery.patch
HASH
)
cp -R "$here/../"round-{144,145,146,147,148,149} "$tmp/"
trial="$tmp/round-149"
export PRIOR_OWNER=0
if [[ ${1:-} == --previous ]]; then
  export PRIOR_OWNER=1
  shift
else
  cat "$here/owner.patch" >> "$trial/recovery.patch"
  cat "$here/restore.patch" >> "$trial/recovery.patch"
fi
if [[ ${1:-} == --regression ]]; then
  shift
else
  cp "$here/check.mjs" "$trial/check.mjs"
fi
bash "$trial/run.sh" --recover "$@"
