#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply the scratch build directory}
tmp=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp "$here/../round-183/browser.cjs" "$tmp/"
(cd "$tmp" && echo '70d4a49301c21be78497278dd0997f9c4bcae974d9b8ab1d2bb2a0b39816b7e9  browser.cjs' | sha256sum -c -)
for round in 184 185;do
  patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-$round/browser.patch"
done
cp "$here/../round-186/context.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-187/browser.patch"
sed -i "s/round-187/round-191/g" "$tmp/context.cjs" "$tmp/browser.cjs"
node "$tmp/context.cjs" "$out"
node "$tmp/browser.cjs" "$out"
sed -e "s/'round-184'/'round-191'/" -e "s/'review-copy','fixture'/'verify-read','reader','review-copy','fixture'/" "$here/../round-184/pending.cjs" > "$tmp/pending.cjs"
node "$tmp/pending.cjs" "$out"
sed 's/round-189/round-191/g' "$here/../round-189/arrival.cjs" >"$tmp/arrival.cjs"
node "$tmp/arrival.cjs" "$out"
sed 's/round-190/round-191/g' "$here/../round-190/rotate.cjs" >"$tmp/rotate.cjs"
node "$tmp/rotate.cjs" "$out"
