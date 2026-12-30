#!/usr/bin/env bash
# Use the round 166 temporary assembly and run both planners against one fixture.
set -euo pipefail
export trial176=$(cd "$(dirname "$0")" && pwd)
export prior176="$trial176/../round-166"
(cd "$prior176" && sha256sum -c <<'HASH'
b7de14209b0b368b972b33acac9d8ec7b663131998b34b041b846930781443c9  run.sh
b35db146c791ca36222c0afd50fb20db4c59699a9dfd9e11a0f00aa8766776bd  check.mjs
84fbf6bd8dbd49210223ff4fb4e4a15431ed4d1c290666c6320161537cd867ed  plan.mjs
HASH
)
{
  sed -e 's/^here=.*/here="$prior176"/' -e '$d' "$prior176/run.sh"
  cat <<'RUN'
cp "$trial176/../round-167/readback.mjs" .
echo '317dab6a0a2311c5192bee7f14147f0164524a85a74fd838fe3f31b2ac9eb65a  readback.mjs' | sha256sum -c -
(cd "$trial176/.." && sha256sum -c <<'HASH'
ac9ff993a091ff7701d66b917153da7b0d5c619b44d8420b5c54c908bc916d85  round-167/check.mjs
cf8d64d79bdb2178ba7330ddcd23c59c2f0936a6e0d9f206b8cc2997bc2fb05e  round-168/result.mjs
39bed64cd2baccb4a608e89db53507002bfdd730acc9e4a20bf3259743cf02bd  round-168/practice.mjs
cdc9c412519b5450c7eb80275b465c71693217e8564872a1178ab5110f07cf85  round-168/check.mjs
HASH
)
cp plan.mjs previous.mjs
cp readback.mjs previous-readback.mjs
cp "$trial176/operation.mjs" .
cp "$trial176/../round-167/check.mjs" receipt.mjs
cp "$trial176/../round-168/"{result,practice}.mjs .
sed '/^for (const root/d' "$trial176/../round-168/check.mjs" >combined.mjs
patch --batch --fuzz=0 -p1 <"$trial176/reuse.patch"
cp "$trial176/reuse.mjs" .
sed -i '1i import {checkReuse} from "./reuse.mjs"
  /assert.equal(accepted.state/a\  await checkReuse(input,accepted)
' check.mjs
node check.mjs "$fixture"
RUN
} | bash -s -- "$@"
