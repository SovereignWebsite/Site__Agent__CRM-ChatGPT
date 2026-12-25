#!/usr/bin/env bash
set -euo pipefail
cd round111/combined/round110-base
node --test *.test.mjs
node practice.mjs
node retry.mjs
node run-retry.mjs focus revised >../../retry.jsonl
node spacing.mjs
node run-spacing.mjs focus revised >../../spacing.jsonl
node compare.mjs
node run-compare.mjs focus fixed >../../corrections.jsonl
node run-visible.mjs focus >../../returns.jsonl
cd ../..
node - <<'JS'
const assert=require('node:assert/strict')
for(const [name,expected] of [['retry',false],['spacing',1],['corrections',5],['returns',3]]){
  const rows=require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(rows.length,18)
  assert.equal(new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
  for(const row of rows)assert.equal(name==='retry'?row.baseline:row.gaps.length,expected)
  console.log(name,rows.length,'configurations passed')
}
JS
