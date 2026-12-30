#!/usr/bin/env bash
# Negative control for the blocked-key oracle. Run on a second scratch copy.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/error.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$here"/../round-{160,165,174} "$tmp/"
patch -d "$tmp/round-174" --batch --fuzz=0 -p1 <"$here/movement.patch"
# Throw inside the page on the first movement sample. No CSP setting changes.
sed -i '/^        const advanced=await page.evaluate/a\          throw new EvalError("synthetic evaluation failure")' "$tmp/round-174/scroll.inc"
sed -i '/^bash .*check.sh" delay$/d' "$tmp/round-174/guard.sh"
if bash "$tmp/round-174/guard.sh" >"$tmp/result" 2>&1; then
  echo "Blocked-key control accepted an evaluation failure" >&2
  exit 1
fi
grep -Fq 'synthetic evaluation failure' "$tmp/result"
grep -Fq 'ArrowDown did not advance within 3000 ms' "$tmp/result"
echo "PASS injected evaluation failure rejected by blocked-key control"
