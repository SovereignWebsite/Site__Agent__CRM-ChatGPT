#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/named.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-192" && sha256sum -c - <<'SUMS'
83b521ff74fa0feb29ac82c7f3570c9efd0ee0664a07e63be039647f681a9467  reopen.cjs
de7dfaa9d680475f85ca6c73fee1ff3326fdd15f06737a412b02576f6c73e8a9  reopen.sh
SUMS
)
cp "$here"/../round-192/reopen.{sh,cjs} "$here/manifest.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/named.patch"
bash "$tmp/reopen.sh" "$@"
