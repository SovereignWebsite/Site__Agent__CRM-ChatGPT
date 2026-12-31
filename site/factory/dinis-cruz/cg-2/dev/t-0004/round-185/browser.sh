#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a scratch directory with the original and revised pages}
tmp=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp "$here/../round-183/browser.cjs" "$tmp/"
(cd "$tmp" && echo '70d4a49301c21be78497278dd0997f9c4bcae974d9b8ab1d2bb2a0b39816b7e9  browser.cjs' | sha256sum -c -)
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-184/browser.patch"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
node "$tmp/browser.cjs" "$out"
sed -e "s/'round-184'/'round-185'/" -e "s/'review-copy','fixture'/'verify-read','reader','review-copy','fixture'/" "$here/../round-184/pending.cjs" > "$tmp/pending.cjs"
node "$tmp/pending.cjs" "$out"
