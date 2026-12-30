#!/usr/bin/env bash
# Add tests to the pinned disposable assembly, keeping all earlier checks.
set -euo pipefail
export here177=$(cd "$(dirname "$0")" && pwd)
export prior177="$here177/../round-176"
(cd "$prior177" && sha256sum -c <<'HASH'
328a4998d01b0af42bf721d47e1e047b3f630ccffb5fbaa622da8179bcec1791  operation.mjs
3a09ff1d4e22b74bae7cb8076306307f3d618b9e3e9011c5d69ab04248ac30e7  reuse.mjs
325062c4b1d5b1422d2d3e19cb0bdd4e7019c84c32d44d31b50f3c115ffa1c95  reuse.patch
dccee6b96df2793ee72e9a3d477983a4c848eb3be689c8d91399212c404b2f72  run.sh
HASH
)
sed -e 's/^export trial176=.*/export trial176="$prior177"/' \
    -e '/^node check.mjs/r '"$here177"'/extend.inc' \
    "$prior177/run.sh" | bash -s -- "$@"
