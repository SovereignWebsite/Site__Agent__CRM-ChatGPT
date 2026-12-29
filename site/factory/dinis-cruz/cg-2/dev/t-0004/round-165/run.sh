#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/turn.XXXXXXXX")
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
patch -d "$trial" --batch --fuzz=0 -p1 < "$here/../round-163/end.patch"
(cd "$trial" && echo '35a8a07d4d70a841cfaff37c120f8afbac301ec972f06cbd7da8e0bb71cf4987  reader.mjs' | sha256sum -c -)
patch -d "$trial" --batch --fuzz=0 -p1 < "$here/../round-164/toolbar.patch"
(cd "$trial" && echo '0be9456f8448968fabeae9c7ae98d160b9e2f4e987793d6b586af9820810f4bb  reader.mjs' | sha256sum -c -)
patch -d "$trial" --batch --fuzz=0 -p1 < "$here/turn.patch"
sed -i 's/TITLE_MODE-reader-/TITLE_MODE-turn-/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
