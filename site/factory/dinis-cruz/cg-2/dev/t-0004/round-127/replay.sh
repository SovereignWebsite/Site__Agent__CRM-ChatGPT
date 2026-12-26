#!/usr/bin/env bash
# Use a disposable parent of round126 and a separate Tool source tree.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round126
: "${TOOL:?Set TOOL to the absolute Tool checkout path}"
[[ "$TOOL" = /* ]]
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi
[[ $(git hash-object "$base/local.mjs") == 4cbd231b088010d80dff1c473ba83f32daae1863 ]]
[[ $(git hash-object "$base/reopen.js") == 45976b4fd8c3078dcd1f9ee074b60edfa76b9f44 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round127
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round127/
cp "$here"/{main-view.mjs,offline.mjs} round127/
cd round127
# A clean second build, separate from the practice UI and without team keys.
mkdir -p tool/crm/team/keys
while read -r blob file; do
  [[ $(git hash-object "$TOOL/$file") == "$blob" ]] || { echo "Tool revision differs in $file"; exit 1; }
  mkdir -p "tool/$(dirname "$file")"
  cp "$TOOL/$file" "tool/$file"
done < "$here/tool-blobs.txt"
# Reuse only the existing mock host, excluding its standalone test runner.
sed -n '/^function host(/,/^}$/p' tool/crm/tests/browser-vault-app-vov.cjs >host.cjs
echo 'module.exports = host' >>host.cjs
node tool/crm/vault-app/build.mjs vov main
patch --batch --forward --fuzz=0 -p1 <"$here/local.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
if (( $# )); then
  node local.mjs
else
  node offline.mjs
fi
