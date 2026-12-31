#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a new scratch directory}
bash "$here/../round-178/build.sh" "$out"
cd "$out/round-168"
sha256sum -c <<'HASH'
d3c5d261c77f4bd48f60e8bc5abc7aa649d460df2434a73bb2a279c917dfae81  index.html
7744bdbba89f707ffeca935a6bba18c52c57a2f9488aa6a26d7a25b3ba7a0579  result.mjs
11e093ded34d915851d2016f95528fb6ab33fe1064a420390cbac01e4b4aecbf  readback.mjs
39bed64cd2baccb4a608e89db53507002bfdd730acc9e4a20bf3259743cf02bd  practice.mjs
2e8437a0c4f16d45bb04b425f67ae82f57816f61a5db3d9c316ba77bf77a5420  plan.mjs
HASH
patch -p1 --batch --fuzz=0 <"$here/example.patch"
mkdir ../old-step
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../old-step/
cp readback.mjs old-reader.mjs
patch -p1 --batch --fuzz=0 <"$here/step.patch"
node check.mjs
cp "$here/step.mjs" .
node --input-type=module <<'JS'
import {practice} from './practice.mjs'
import {checkStep} from './step.mjs'
import {checkHistory} from './history.mjs'
import {checkCounts} from './counts.mjs'
for(const root of ['crm','board']){
  const prepared=practice(root)
  checkCounts(prepared)
  checkHistory(prepared)
  checkStep(prepared)
}
JS
