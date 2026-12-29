#!/usr/bin/env bash
# Reassemble just the round 142 comparison helpers on a disposable copy.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src=$(dirname "$here")
tmp=$(mktemp -d "$PWD/check.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
out=$tmp/round142/dev
mkdir -p "$out/dev/crm/model"
cp "${1:?Tool dev checkout required}/crm/model/crm.mjs" "$out/dev/crm/model/"
cp "$src/round-69/retry-fixture.cjs" "$src/round-78/"{copies,title.test}.mjs "$out/"
cp "$src/round-78/title-preview.mjs" "$out/old.mjs"
cp "$src/round-101/title-preview.mjs" "$src/round-101/coverage.test.mjs" \
   "$src/round-102/source.test.mjs" "$src/round-103/refs.test.mjs" \
   "$src/round-106/review.test.mjs" "$src/round-108/validation.test.mjs" \
   "$src/round-109/"spacing-note{,.test}.mjs "$src/round-113/check-download.mjs" \
   "$here/revisions.mjs" "$out/"
if [[ -n ${2:-} ]]; then
  node -e 'require(process.argv[1])(process.argv[2])' "$out/retry-fixture.cjs" "$2"
  echo 'Design fixture verified'
fi
cd "$out"
for file in 102/source 106/review 108/validation 124/folder; do
  # Later hunks concern the browser, which is outside this model check.
  sed '/^--- a\/reopen.js/,$d' "$src/round-$file.patch" | patch -p1 --batch --fuzz=0
done
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify dev/crm/model/crm.mjs 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
verify title-preview.mjs 7cc735d4838aa416586c75c2ca12a593b6cf86ee
verify check-download.mjs 1911adc89a6256fe0e44c88ebeeb88dc67a36003
node --test *.test.mjs
node revisions.mjs
cd "$tmp"
node "$src/round-152/stale.mjs"
node "$src/round-156/queues.mjs"
node "$src/round-157/tagged.mjs"
