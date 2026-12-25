#!/usr/bin/env bash
# Run on synthetic copies only. Reuse a completed round 107 or build it first.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ ! -d round107 ]]; then
  if [[ -d round106 ]]; then
    bash "$here/../round-107/walk.sh"
  else
    bash "$here/../round-107/replay.sh"
  fi
fi
mkdir round108
mkdir round108/{original,revised}
cp -R round107/{dev,copies.mjs,retry-fixture.cjs,title-preview.mjs,run-visible.mjs,trial} round108/original/
cp "$here/compare.mjs" round108/original/
cp -R round107/{dev,copies.mjs,retry-fixture.cjs,title-preview.mjs,check.mjs,visible.mjs,prepare.mjs,practice.mjs,reopen.js} round108/revised/
cp round106/{old.mjs,*.test.mjs} "$here"/{compare.mjs,validation.test.mjs} round108/revised/
mkdir round108/revised/trial
cp -R round106/focus/crm round108/revised/trial/
cd round108
(
  cd original
  node compare.mjs
  node run-compare.mjs focus baseline >../before.jsonl
)
(
  cd revised
  patch --batch --fuzz=0 --forward -p1 <"$here/validation.patch"
  node --test *.test.mjs
  node prepare.mjs
  (cd trial && node crm/vault-app/build.mjs vov vov)
  node practice.mjs
  node visible.mjs
  node compare.mjs
  node run-compare.mjs focus fixed >../after.jsonl
  node run-visible.mjs focus >../returns.jsonl
)
node - <<'JS'
const assert=require('node:assert/strict')
const rows=(file,n)=>{
  const data=require('node:fs').readFileSync(file+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(data.length,18)
  assert.equal(new Set(data.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
  for(const row of data)assert.equal(row.gaps.length,n)
  return data
}
const before=rows('before',0), after=rows('after',5), previous=rows('returns',3)
const correction=after.flatMap(r=>r.gaps.slice(0,4))
console.log('Editor losses before',before.length,'Visible corrections after',correction.length,
  'Minimum field and feedback clearance',...[0,1].map(i=>Math.min(...correction.map(g=>g[i]))))
console.log('Returns after correction',after.length,'Previous returns',previous.flatMap(r=>r.gaps).length)
JS
