#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a new scratch directory}
bash "$here/../round-180/build.sh" "$out"
cd "$out/round-168"
sha256sum -c <<'HASH'
88349953dd511284ee178e185537ea75f081c9ced5a1bcd7ec50ecdeef188e3f  index.html
8b6fab4c06716ee6e843843809a6cc73d3c163ca252bfb13033087e07b31652d  result.mjs
491f7781eaf10928d0225a33bf8ebd79b3702212840523fae788c7fb821a8d0a  readback.mjs
02b55f549dfe5c7843b385c1a09a55dccc5b4562f15c689555d9eee3457e8fde  practice.mjs
4b4dafcba0affda1fa976a1f34a0626bba4df9a78db1a77bc701da6b95a27a57  plan.mjs
HASH
patch -p1 --batch --fuzz=0 <"$here/example.patch"
mkdir ../old-stage
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../old-stage/
cp readback.mjs prior-stage.mjs
patch -p1 --batch --fuzz=0 <"$here/decision.patch"
node check.mjs
cp "$here/stage.mjs" .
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
