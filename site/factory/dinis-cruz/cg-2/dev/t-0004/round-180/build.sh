#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a new scratch directory}
bash "$here/../round-179/build.sh" "$out"
cd "$out/round-168"
sha256sum -c <<'HASH'
316fc3208c51eaefa3536ae1e51a1ba3e822c4278f760fd4e1b4f04c78a08281  index.html
cabf88f44b24d98269b3d3a205094c6a8c54ec1041812618ac9ccb46f53830ff  result.mjs
71601bd4a8f77acfdef486e23fbbfb2965049e58df53fa306f8dffc58e7a6e8e  readback.mjs
ad16c6f0e1f074b8472e7b01435934191622320f470d869e5e782f315f5262ea  practice.mjs
88a0fc1a10d70d449b55767241e5aa1c69543c51de181cf4b4dc117ac5388112  plan.mjs
HASH
patch -p1 --batch --fuzz=0 <"$here/example.patch"
mkdir ../old-owner
cp index.html practice.mjs operation.mjs result.mjs readback.mjs ../old-owner/
cp readback.mjs prior-owner.mjs
patch -p1 --batch --fuzz=0 <"$here/owner.patch"
node check.mjs
cp "$here/owner.mjs" .
node --input-type=module <<'JS'
import {practice} from './practice.mjs'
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
}
JS
