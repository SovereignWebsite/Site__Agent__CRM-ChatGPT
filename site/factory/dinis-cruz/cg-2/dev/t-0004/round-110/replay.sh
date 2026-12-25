#!/usr/bin/env bash
# Synthetic copies only. Reuse the pinned round 109 output if present.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ -d round109/revised && -d round106/focus ]]; then
  prev=round109/revised
  focus=round106/focus
else
  bash "$here/assemble.sh"
  prev=round110-base
  focus=round110-base/focus
fi
mkdir round110
mkdir round110/{original,revised}
cp -R "$prev"/{dev,trial,copies.mjs,retry-fixture.cjs,title-preview.mjs,run-visible.mjs} round110/original/
cp "$here/retry.mjs" round110/original/
cp -R "$prev"/{dev,retry-fixture.cjs,*.mjs,reopen.js} round110/revised/
mkdir round110/revised/trial
cp -R "$focus"/crm round110/revised/trial/
cp "$here/retry.mjs" round110/revised/
cd round110
(
  cd original
  node retry.mjs
  node run-retry.mjs focus baseline >../before.jsonl
)
(
  cd revised
  patch --batch --forward --fuzz=0 -p1 <"$here/read.patch"
  node --test *.test.mjs
  node prepare.mjs
  (cd trial && node crm/vault-app/build.mjs vov vov)
  node practice.mjs
  node visible.mjs
  node retry.mjs
  node run-retry.mjs focus revised >../after.jsonl
  node spacing.mjs
  node run-spacing.mjs focus revised >../spacing.jsonl
  node compare.mjs
  node run-compare.mjs focus fixed >../corrections.jsonl
  node run-visible.mjs focus >../returns.jsonl
)
node - <<'JS'
const assert=require('node:assert/strict')
for(const [name,expected] of [['before',true],['after',false],['spacing',1],['corrections',5],['returns',3]]){
  const rows=require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(rows.length,18)
  assert.equal(new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
  for(const row of rows)assert.equal(typeof expected==='boolean'?row.baseline:row.gaps.length,expected)
  console.log(name,rows.length,'configurations passed')
}
JS
