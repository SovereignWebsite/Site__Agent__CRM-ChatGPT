#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp "$here/../round-177/browser.cjs" "$tmp/"
(cd "$tmp" && echo 'a13a2260a34396542b47143bf9b9eb3e2e72c98227a740758bb018516d021127  browser.cjs' | sha256sum -c -)
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
node "$tmp/browser.cjs" "${1:?Path to round 178 build}"
