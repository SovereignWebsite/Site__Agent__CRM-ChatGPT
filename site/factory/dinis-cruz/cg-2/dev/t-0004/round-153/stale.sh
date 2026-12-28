#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/stale.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-152" && sha256sum -c <<'HASH'
c48b69de5183a13941ec723c8b564e1ccba2374b8a4e6022a6dba37400068da7  stale.mjs
74ccf416b1fc1d2229fd3d9ba64a215f4e8a8a9987369828478a712038e794dd  evidence.mjs
HASH
)
cp "$here/../round-152/"{stale,evidence}.mjs "$tmp/"
patch -d "$tmp" --batch --fuzz=0 -p1 <"$here/evidence.patch"
patch -d "$tmp" --batch --fuzz=0 -p1 <"$here/stale.patch"
node "$tmp/stale.mjs"
