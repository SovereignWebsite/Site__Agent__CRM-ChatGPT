#!/usr/bin/env bash
# Stage the existing ViV builder and both watcher variants outside the input trees.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
(cd "$src" && sha256sum -c - <<'SUMS'
94662d183e9bef26c307f76aa4cee5e91ac175bf4fa29883df1c8af3bdb6527f  round-193/manifest.cjs
4e626cae754c7c3b8af6d45d289e935d22bc014cd98d193ba0cc5b80490d9845  round-196/replay.sh
5fa1e4f94bc61dba71269c93ad7f313ebca8737e37bdf72e0bfa96aae81857a1  round-196/resize.cjs
290e47884e17ff8e4bae397af440d36d7b28fe4eb29bc86294326916064c99d5  round-196/watch.js
SUMS
)
stage=$(mktemp -d "$PWD/ending.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
cp -R "$src/round-193" "$src/round-195" "$src/round-196" "$stage/"
run="$stage/round-196"
cp "$here/ending.cjs" "$run/"
cp "$run/watch.js" "$run/next.js"
patch --batch --fuzz=0 "$run/next.js" <"$here/end.patch"
patch --batch --fuzz=0 "$run/replay.sh" <"$here/build.patch"
sed -i 's/watch.js/next.js/' "$run/lifecycle.cjs"
node "$run/lifecycle.cjs"
bash "$run/replay.sh" "$@"
