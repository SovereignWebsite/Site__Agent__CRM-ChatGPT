#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a new scratch directory}
bash "$here/../round-177/build.sh" "$out"
cd "$out/round-168"
sha256sum -c <<'HASH'
ec03ab14fcbb918b5a9d5b6930979a6224ca2c8cd5702028345f8eb528953b86  index.html
55792009725e6240534af0ed23d4808ba1003498616445b3a908cf1332a11de3  readback.mjs
08040d4b8ab349b2dcd6aace29fb70febd0dd6f6c3963d5f5ddc782c90c68c2f  result.mjs
HASH
patch -p1 --batch --fuzz=0 <"$here/example.patch"
mkdir ../previous
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../previous/
cp readback.mjs baseline.mjs
patch -p1 --batch --fuzz=0 <"$here/history.patch"
node check.mjs
cp "$here/history.mjs" .
node --input-type=module <<'JS'
import {practice} from './practice.mjs'
import {checkHistory} from './history.mjs'
import {checkCounts} from './counts.mjs'
for(const root of ['crm','board']){
  const prepared=practice(root)
  checkCounts(prepared)
  checkHistory(prepared)
}
JS
