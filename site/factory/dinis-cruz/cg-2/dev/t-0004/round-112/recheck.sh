#!/usr/bin/env bash
# Run after replay.sh or round 111 build.sh, from the same disposable parent.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir retry112
cp -R round111/combined/round110-base/{dev,trial,*.mjs,retry-fixture.cjs} retry112/
cp "$here/question.js" retry112/
cd retry112
node --test *.test.mjs
node retry.mjs
node - <<'JS'
const fs=require('node:fs'), assert=require('node:assert/strict')
const file='run-retry.mjs'
const code=fs.readFileSync(file,'utf8')
const marker='  const page=await open({vaultId:A})\n  await inspect(page,A)'
assert.equal(code.split(marker).length,2)
fs.writeFileSync(file,code.replace(marker,marker+"\n  await page.addScriptTag({content:readFileSync('question.js','utf8')})"))
JS
node run-retry.mjs focus revised >retry.jsonl
node - <<'JS'
const assert=require('node:assert/strict')
const rows=require('node:fs').readFileSync('retry.jsonl','utf8').trim().split('\n').map(JSON.parse)
assert.equal(rows.length,18)
assert.equal(new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
assert.ok(rows.every(r=>r.baseline===false))
console.log('Stale review and failed read checks passed in all 18 configurations')
JS
