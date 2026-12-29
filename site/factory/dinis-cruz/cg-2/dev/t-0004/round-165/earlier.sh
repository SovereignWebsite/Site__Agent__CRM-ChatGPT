#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/earlier.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-164" && sha256sum -c <<'HASH'
0a4961f2db76a5ea8c8e38161fe6eeb72df15a81ac62258d7b88ae09b6428bc2  check.sh
75452c71cef9ea2073ce6c0b7ae164680492248e9c8b813e731fc721c829b392  toolbar.inc
HASH
)
cp -R "$here/../"round-{160,164} "$tmp/"
# Only the small-scroll turn expectation changes. Keep the original
# assertion that the preceding height change must leave scrollY alone.
sed -i "s/Math.abs(m.boxes\\[12\\].top-m.edge-10)/Math.abs(distance-10)/" "$tmp/round-164/toolbar.inc"
grep -Fq "if(mode==='small') assert.ok(Math.abs(distance-10)<=2)" "$tmp/round-164/toolbar.inc"
cp long-ending-1.html "$tmp/"
cp long-turn-1.html "$tmp/long-toolbar-1.html"
(cd "$tmp" && bash round-164/check.sh)
