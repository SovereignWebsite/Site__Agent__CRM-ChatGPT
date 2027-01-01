#!/usr/bin/env bash
# Run on scratch copies only. Use an unused directory for the four candidate files.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
[[ $# == 5 && ! -e "$5" ]] || { echo 'Supply Tool, build, header diff, drawer diff and new output directory'; exit 2; }
(cd "$src" && sha256sum -c - <<'SUMS'
74773bd963a44ea6ee6bbabdb6f795d94ebd883060a38a4df6a0950fe21cab0e  round-195/question.cjs
9d41a52aca660d017904c10c2d933b1322d9f08cb43289b117503cfece60b269  round-195/replay.sh
290e47884e17ff8e4bae397af440d36d7b28fe4eb29bc86294326916064c99d5  round-196/watch.js
e115505172e3d548e3d2ed0e8d9808e163eacd6a2c88abd0f2460b3e1d073799  round-197/end.patch
063f840945dc62ae34d301781ef583178d06c432b9043f1d97b8540f319c687f  round-198/check.cjs
bb4a4903d82e0d87dc74fb2468da6e221a527e1a37a964f4b0fcb399b4a055d7  round-198/export.cjs
2c1475018532bef10ff179f12f001ee5e053f6e58679e34782c0aadb6c8c1cf1  round-199/word.patch
94662d183e9bef26c307f76aa4cee5e91ac175bf4fa29883df1c8af3bdb6527f  round-193/manifest.cjs
SUMS
)
stage=$(mktemp -d "$PWD/reflow.XXXXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir "$stage/run" "$stage/round-193"
cp "$src/round-193/manifest.cjs" "$stage/round-193/"
cp "$src/round-196/watch.js" "$stage/run/control.js"
for change in "$src/round-197/end.patch" "$src/round-199/word.patch"; do
  patch --batch --fuzz=0 "$stage/run/control.js" <"$change"
done
cp "$stage/run/control.js" "$stage/run/candidate.js"
patch --batch --fuzz=0 "$stage/run/candidate.js" <"$here/space.patch"
cp "$src/round-198/export.cjs" "$stage/run/export.cjs"
patch --batch --fuzz=0 "$stage/run/export.cjs" <"$here/export.patch"
sed -e 's/856,857/1020,1028/' -e "s/repeat(25)+'Example'/repeat(30)+'Example '/" "$src/round-198/check.cjs" >"$stage/run/phone.cjs"
cp "$here/check.cjs" "$stage/run/"
sed '/^async function openQuestion/,$d' "$src/round-195/question.cjs" >"$stage/run/setup.cjs"
echo 'module.exports = { fs, path, assert, tmp, host, linked, fallback, namedDone }' >>"$stage/run/setup.cjs"
# Reuse upstream input checks, model comparison, host and both pinned UI diffs.
sed -e 's/for mode in dev header drawer combined fixed/for mode in combined/' \
    -e '/^  if \[\[ $mode == fixed/,$d' "$src/round-195/replay.sh" >"$stage/run/build.sh"
cat >>"$stage/run/build.sh" <<'BUILD'
  file="$dir/crm/llm/panel.mjs"
  sed '/^  function close({ focus/i\  let stopWatching;
    /^  function close({ focus/s/panel.hidden = true;/stopWatching?.(); panel.hidden = true;/
    /if (doc.activeElement === q .*q.scrollIntoView/a\    stopWatching?.(); stopWatching = watchQuestion(panel, q);
  ' "$file" > "$tmp/panel.base"
  grep -q 'stopWatching = watchQuestion' "$tmp/panel.base"
  for variant in control candidate; do
    cat "$tmp/panel.base" "$here/$variant.js" >"$file"
    node "$dir/crm/vault-app/build.mjs" vov "$tmp/$variant/vov"
  done
done
node "$here/export.cjs" "$tmp" "$copy"
node "$here/check.cjs" "$tmp"
PHONE_OUTPUT="$tmp/candidate-board-linked.html" node "$here/phone.cjs"
mkdir "$5"
cp "$tmp"/candidate-*.html "$5/"
BUILD
bash "$stage/run/build.sh" "$@"
