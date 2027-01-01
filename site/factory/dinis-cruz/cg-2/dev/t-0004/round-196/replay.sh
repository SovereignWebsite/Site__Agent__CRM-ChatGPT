#!/usr/bin/env bash
# Reuse the checked round 195 builder on copies. Keep its first-open fix as control.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
prev="$here/../round-195"
(cd "$prev" && sha256sum -c - <<'HASH'
74773bd963a44ea6ee6bbabdb6f795d94ebd883060a38a4df6a0950fe21cab0e  question.cjs
9d41a52aca660d017904c10c2d933b1322d9f08cb43289b117503cfece60b269  replay.sh
cdd6b320ce0c6305084345c972de73f024d5cf47f8cbe56de2d37fab8c8f8160  reveal.js
HASH
)
tmp=$(mktemp -d "$PWD/drawer.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/run" "$tmp/round-193"
cp "$here/../round-193/manifest.cjs" "$tmp/round-193/"
cp "$prev/reveal.js" "$here/watch.js" "$here/resize.cjs" "$tmp/run/"
sed '/^async function openQuestion/,$d' "$prev/question.cjs" >"$tmp/run/setup.cjs"
echo 'module.exports = { chromium, assert, fs, path, tmp, host, linked, fallback, namedDone, expectTitle }' >>"$tmp/run/setup.cjs"
sed -e 's/for mode in dev header drawer combined fixed/for mode in fixed/' \
    -e '/^node .*question.cjs/d' "$prev/replay.sh" >"$tmp/run/build.sh"
cat >>"$tmp/run/build.sh" <<'BUILD'
dir="$tmp/fixed"
file="$dir/crm/llm/panel.mjs"
# Replace only the staged first-open block. Retain PR 21's existing focus logic.
sed -i '/\/\/ After the existing Ask focus logic/,/^    }$/d
  /^  function close({ focus/i\  let stopWatching;
  /^  function close({ focus/s/panel.hidden = true;/stopWatching?.(); panel.hidden = true;/
  /if (doc.activeElement === q .*q.scrollIntoView/a\    stopWatching?.(); stopWatching = watchQuestion(panel, q);
' "$file"
cat "$here/watch.js" >>"$file"
grep -q 'stopWatching = watchQuestion' "$file"
node "$dir/crm/vault-app/build.mjs" vov "$tmp/watched/vov"
node "$here/resize.cjs" "$tmp" "$copy"
BUILD
bash "$tmp/run/build.sh" "$@"
