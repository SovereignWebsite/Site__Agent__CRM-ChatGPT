#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/review.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
team=${2:?Path to a read-only team checkout}
cp "${1:?Path to Tool dev}/crm/model/crm.mjs" "$tmp/"
cp "$team/dev/t-0004/"{adapter,board}.mjs "$tmp/"
cp "$here/../round-7/review.mjs" "$here/../round-69/retry-fixture.cjs" "$here/../round-78/copies.mjs" "$tmp/"
cp "$here/"{plan,check}.mjs "$tmp/"
fixture=$(realpath "$team/design/t-0005/round-8/data.json")
cd "$tmp"
sha256sum -c <<'HASH'
0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0  adapter.mjs
44b994405ed35452fa6e742b85549c724ba6052ae799eaccab3b5e99eb75f96b  board.mjs
96bf19a7a4310f65cb538bf4ce563fd9458b15a36736dde002999121957ce297  review.mjs
7ece924f147fafc17085c56fa00fdd917cc9563af14d31c5f3e01e09a5910061  copies.mjs
2fb80368fb1ef8fda13d834585d096df8e949af62b47a0ca054aaebe241ebea3  retry-fixture.cjs
HASH
test "$(git hash-object crm.mjs)" = 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
# Permit only the two flat task roots on this copy. Review still requires
# the host-held origin and current target paths to match exactly.
patch -p1 --batch --fuzz=0 <"$here/layout.patch"
cp "$here/../round-101/title-preview.mjs" .
for file in 102/source 106/review 108/validation; do
  sed '/^--- a\/reopen.js/,$d' "$here/../round-$file.patch" | patch -p1 --batch --fuzz=0
done
test "$(git hash-object title-preview.mjs)" = 7cc735d4838aa416586c75c2ca12a593b6cf86ee
node check.mjs "$fixture"
