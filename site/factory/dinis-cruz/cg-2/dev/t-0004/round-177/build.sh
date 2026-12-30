#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
out=${1:?Supply a new scratch directory}
(cd "$src" && sha256sum -c <<'HASH'
328a4998d01b0af42bf721d47e1e047b3f630ccffb5fbaa622da8179bcec1791  round-176/operation.mjs
325062c4b1d5b1422d2d3e19cb0bdd4e7019c84c32d44d31b50f3c115ffa1c95  round-176/reuse.patch
84fbf6bd8dbd49210223ff4fb4e4a15431ed4d1c290666c6320161537cd867ed  round-166/plan.mjs
317dab6a0a2311c5192bee7f14147f0164524a85a74fd838fe3f31b2ac9eb65a  round-167/readback.mjs
cf8d64d79bdb2178ba7330ddcd23c59c2f0936a6e0d9f206b8cc2997bc2fb05e  round-168/result.mjs
39bed64cd2baccb4a608e89db53507002bfdd730acc9e4a20bf3259743cf02bd  round-168/practice.mjs
HASH
)
bash "$src/round-173/build.sh" "$out"
cd "$out/round-168"
echo 'b82e49af693e9a9eca739507f04cfe4cf2cece3a6dd74b3c2d1d13123f4fcf8b  index.html' | sha256sum -c -
cp "$src/round-166/plan.mjs" "$src/round-176/operation.mjs" ../round-167/readback.mjs .
patch -p1 --batch --fuzz=0 <"$src/round-176/reuse.patch"
patch -p1 --batch --fuzz=0 <"$here/example.patch"
mkdir ../control
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../control/
patch -p1 --batch --fuzz=0 <"$here/count.patch"
node check.mjs
cp "$here/check.mjs" counts.mjs
node --input-type=module <<'JS'
import {checkCounts} from './counts.mjs'
import {practice} from './practice.mjs'
for(const root of ['crm','board']) checkCounts(practice(root))
JS
