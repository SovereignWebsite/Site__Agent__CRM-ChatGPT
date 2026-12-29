#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-160"
(cd "$previous" && sha256sum -c <<'HASH'
4becc77e83c225d3a7285d446845e9628f4fa8568a25be5a1cee4780d3b45e73  check.mjs
HASH
)
file=$(mktemp "$PWD/rotation.XXXXXXXX.mjs")
trap 'rm -f "$file"' EXIT
# Reuse the synthetic sample builder and the version 5 → 6 keyboard replay.
sed -e '/^    const measure=/,$d' -e 's/long-evidence-1/long-reader-1/g;s/long-resize-1/long-evidence-1/g;s/evidence-24/reader-24/g' "$previous/check.mjs" > "$file"
cat "$here/rotation.inc" >> "$file"
node "$file" "$@"
