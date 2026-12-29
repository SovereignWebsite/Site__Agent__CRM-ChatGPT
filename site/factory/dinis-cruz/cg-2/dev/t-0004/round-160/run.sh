#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/evidence-copy.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-159" && sha256sum -c <<'HASH'
f8cce06e6106ef10ae57539221069fd542cb73e83a52bcad8c246e8060fc2766  run.sh
cf68e43f28f1102f8843137b3a1b13a3401de79dff858de5ae0f46185fcbf0c8  resize.mjs
HASH
)
cp -R "$here/../"round-{152,153,154,155,156,157,158,159} "$tmp/"
trial="$tmp/round-159"
patch -d "$trial" --batch --fuzz=0 -p1 <"$here/resize.patch"
sed -i 's/\$TITLE_MODE-resize-/\$TITLE_MODE-evidence-/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
