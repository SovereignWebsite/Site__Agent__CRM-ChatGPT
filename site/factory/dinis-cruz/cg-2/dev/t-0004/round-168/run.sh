#!/usr/bin/env bash
set -euo pipefail
export here168=$(cd "$(dirname "$0")" && pwd)
export prev167="$here168/../round-167"
(cd "$prev167" && sha256sum -c <<'HASH'
317dab6a0a2311c5192bee7f14147f0164524a85a74fd838fe3f31b2ac9eb65a  readback.mjs
1c7dd79a5f464a112abf1cd3edee8442925a6fc3e5746eba3b15545a38809bde  run.sh
HASH
)
# Add a second check to the isolated assembly only.
sed -e 's/^export trial=.*/export trial="$prev167"/' \
    -e '/^import {check} from/i import {checkCombined} from "./combined.mjs"' \
    -e 's/await check(accepted,adapter)/await check(accepted,adapter); checkCombined(accepted)/' \
    -e '/^cp .* receipt.mjs/a\
sed "/^for (const root/d" "$here168/check.mjs" >combined.mjs\
cp "$here168/practice.mjs" .\
sed "s|../round-167/readback.mjs|./readback.mjs|" "$here168/result.mjs" >result.mjs' \
    "$prev167/run.sh" | bash -s -- "$@"
