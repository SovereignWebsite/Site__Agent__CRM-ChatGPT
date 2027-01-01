#!/usr/bin/env bash
# New HTML path plus the same four input paths as round 198.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
[[ $# == 5 && ! -e "$5" ]] || { echo 'Supply Tool, build, header diff, drawer diff and an unused HTML path'; exit 2; }
(cd "$src/round-198" && sha256sum -c - <<'HASH'
db93865732772cbda96346a621f32eab2fbfdb05bb770f5b1c83cd022824fda2  build.sh
063f840945dc62ae34d301781ef583178d06c432b9043f1d97b8540f319c687f  check.cjs
bb4a4903d82e0d87dc74fb2468da6e221a527e1a37a964f4b0fcb399b4a055d7  export.cjs
HASH
)
stage=$(mktemp -d "$PWD/word.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
bash "$src/round-198/build.sh" "$1" "$2" "$3" "$4" "$stage/control.html"
cp -R "$src"/round-{193,195,196,197,198} "$stage/"
run="$stage/round-198"
export WORD_PATCH="$here/word.patch"
# Apply the extra hunk after the pinned grapheme change, on the staged watcher only.
sed -i '/^cp .*ending.cjs/a sed -i '\''/^patch .*end.patch/a patch --batch --fuzz=0 "$run/next.js" <"$WORD_PATCH"'\'' "$stage/round-197/replay.sh"' "$run/build.sh"
sed -i 's/q.value.length - 1,/q.value.length - 7,/; s/selected e in Example/selected word Example/' "$run/export.cjs"
sed -i 's/856,857/850,857/' "$run/check.cjs"
bash "$run/build.sh" "$1" "$2" "$3" "$4" "$stage/word.html"
node "$here/check.cjs" "$stage/control.html" "$stage/word.html"
cp -n "$stage/word.html" "$5"
cmp "$stage/word.html" "$5"
