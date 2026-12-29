#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/ending.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-161" && sha256sum -c <<'HASH'
b55d2dd40383eed3932bcd5a9d98e67c52900c6be4adaeb4e6b8ba4a9dd4ea06  reader.mjs
a7dd2da256902e232458cfdd0f2408a6862dd9f4656f9cc0dc684c2bc5eefbab  run.sh
HASH
)
cp -R "$here/../"round-{152,153,154,155,156,157,158,159,160,161} "$tmp/"
trial="$tmp/round-161"
patch -d "$trial" --batch --fuzz=0 -p1 < "$here/../round-162/fragment.patch"
(cd "$trial" && echo 'bc380083738564e108968d8a2a542184caa10edb49827ab59918af4b4ef85f9b  reader.mjs' | sha256sum -c -)
patch -d "$trial" --batch --fuzz=0 -p1 < "$here/end.patch"
sed -i 's/TITLE_MODE-reader-/TITLE_MODE-ending-/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
