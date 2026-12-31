#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a new scratch directory}
bash "$here/../round-181/build.sh" "$out"
cd "$out/round-168"
sha256sum -c <<'HASH'
cdc9c412519b5450c7eb80275b465c71693217e8564872a1178ab5110f07cf85  check.mjs
d0353a60f183aff2d55c8536bc60a17f62f2a914f79d2f0c0eca55f956c840d5  result.mjs
HASH
mkdir ../old-receipt
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../old-receipt/
patch --batch --fuzz=0 -p1 <"$here/receipt.patch"
patch --batch --fuzz=0 -p1 <"$here/expected.patch"
node check.mjs
node --input-type=module <<'JS'
import {practice} from './practice.mjs'
import {checkStage} from './stage.mjs'
import {checkOwner} from './owner.mjs'
import {checkStep} from './step.mjs'
import {checkHistory} from './history.mjs'
import {checkCounts} from './counts.mjs'
for(const root of ['crm','board']){
  const prepared=practice(root)
  checkCounts(prepared)
  checkHistory(prepared)
  checkStep(prepared)
  checkOwner(prepared)
  checkStage(prepared)
}
JS
