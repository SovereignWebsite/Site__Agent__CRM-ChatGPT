#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/reader.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-160" && sha256sum -c <<'HASH'
5c27cf25887b45df7c658c3dbae98bb1f1df271201d90c5447d4b4e100aa91fd  run.sh
9d369a6617afcc80bf88495bd575df67129003e2c322683e980e8ed5b31aea7b  resize.patch
HASH
)
cp -R "$here/../"round-{152,153,154,155,156,157,158,159,160} "$tmp/"
trial="$tmp/round-160"
# Use the same viewer pipeline with the new listener in place of the patched one.
cp "$here/reader.mjs" "$trial/"
sed -i 's|^patch -d .*|cp "$here/reader.mjs" "$trial/resize.mjs"|;s/TITLE_MODE-evidence-/TITLE_MODE-reader-/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
