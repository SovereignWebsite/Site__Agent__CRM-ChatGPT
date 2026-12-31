#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/replay.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp "$here/../round-179/browser.cjs" "$tmp/"
(cd "$tmp" && echo '1e97a7bd42e01ad34529b4a3b19b8f9597f13592ea1859f8ada1f2d8a5b6fc2b  browser.cjs' | sha256sum -c -)
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-181/browser.patch"
(cd "$tmp" && echo "707ab334e9af52c2841a84c165e5c32773d020b73a06e591a6dec048f01e5e56  browser.cjs" | sha256sum -c -)
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/browser.patch"
node "$tmp/browser.cjs" "${1:?Path to round 182 build}"
