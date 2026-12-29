#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-160"
(cd "$previous" && sha256sum -c <<'HASH'
4becc77e83c225d3a7285d446845e9628f4fa8568a25be5a1cee4780d3b45e73  check.mjs
HASH
)
file=$(mktemp "$PWD/toolbar.XXXXXXXX.mjs")
trap 'rm -f "$file"' EXIT
# Use the pinned ViV sample builder and version 5 → 6 keyboard sequence.
sed -e '/^    const measure=/,$d' \
    -e 's/long-evidence-1/long-toolbar-1/g;s/long-resize-1/long-ending-1/g;s/evidence-24/toolbar-single-24/g' \
    -e "/record.refs.push/a\\    for(const i of long==='pair'?[11,12]:[11]) record.refs[i]+='/'+ 'long-reference-segment-'.repeat(84)" \
    -e "/^  process.exit/i\\  writeFileSync('toolbar-24.html',sample(true,'board',fallback,'pair').html,{flag:'wx'})" \
    "$previous/check.mjs" > "$file"
cat "$here/toolbar.inc" >> "$file"
node "$file" "$@"
