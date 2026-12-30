#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/csp.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp -R "$here"/../round-{160,165,174} "$tmp/"
(cd "$tmp/round-174" && sha256sum -c <<'HASH'
2196d0fb0d98f2e9d09ea053b841d67a5cea37da1d79a2e8de75359814e93f5e  check.sh
aec69c978d1035f4a437f5d7c167f20d42e5f9515118741434fd4eee1b18a034  guard.sh
fe42f7eaddf352a73061d500b2e7f33d16f72af1c5524a793eaecb9be444409d  scroll.inc
HASH
)
patch -d "$tmp/round-174" --batch --fuzz=0 -p1 <"$here/movement.patch"
bash "$tmp/round-174/guard.sh"
bash "$tmp/round-174/check.sh"
