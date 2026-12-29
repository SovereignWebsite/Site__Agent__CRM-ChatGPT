#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-160"
(cd "$previous" && sha256sum -c <<'HASH'
4becc77e83c225d3a7285d446845e9628f4fa8568a25be5a1cee4780d3b45e73  check.mjs
HASH
)
file=$(mktemp "$PWD/fragment.XXXXXXXX.mjs")
trap 'rm -f "$file"' EXIT
# Keep the same synthetic files, loaders and keyboard sequence, extending only URL 12.
sed -e '/^    const measure=/,$d' \
    -e 's/long-evidence-1/long-fragment-1/g;s/long-resize-1/long-reader-1/g;s/evidence-24/fragment-24/g' \
    -e "/record.refs.push/a\\    record.refs[11] += '/' + 'long-reference-segment-'.repeat(84)" \
    "$previous/check.mjs" > "$file"
cat "$here/fragment.inc" >> "$file"
node "$file" "$@"
