#!/usr/bin/env bash
set -euo pipefail
export here180=$(cd "$(dirname "$0")" && pwd)
export prior180="$here180/../round-179"
(cd "$prior180" && sha256sum -c <<'HASH'
212a2fa02d0a11db343696d84617c850383901fd9f38fc96560287ddbbffab32  pilot.sh
b5a9a1daee52a7cf95274e9518a6bb200685fa1053b33b65fae2c2fa47bf0e88  extend.inc
f0330ea04d16a67c6f5ac634b9814c13ffe3e1aec12740ed9bdd77cbcf401d18  step.patch
HASH
)
# Insert the owner checks after the previous next-step checks in the temporary assembly.
sed -e 's/^export here179=.*/export here179="$prior180"/' \
    -e '/^  cat .*extend.inc"/a\  cat "$here180/extend.inc"' \
    "$prior180/pilot.sh" | bash -s -- "$@"
