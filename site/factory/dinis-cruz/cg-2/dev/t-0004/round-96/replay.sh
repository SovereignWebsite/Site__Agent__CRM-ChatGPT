#!/usr/bin/env bash
# Run from the completed round 95 replay directory. Leave that build intact.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir round96
cp -R trial dev copies.mjs title-preview.mjs retry-fixture.cjs unicode.mjs original.mjs round96/
cd round96
mkdir scoped
cp -R trial/crm scoped/
patch -d scoped --batch --forward --fuzz=0 -p1 <"$here/scope.patch"
(cd scoped && node crm/vault-app/build.mjs vov vov)
cp "$here/contexts.mjs" .
patch --batch --forward --fuzz=0 -p1 <"$here/test.patch"
node unicode.mjs >contexts.jsonl
sed 's/trial/scoped/g;s/e047b3bed51afb41/28f00c88a1f4e837/g;s/b753616e304599ca/a71d244aa2f4140b/g' original.mjs >deadlines.mjs
node deadlines.mjs >deadlines.jsonl
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const rows=read('contexts.jsonl'), deadlines=read('deadlines.jsonl')
assert.equal(rows.length,24)
assert.equal(deadlines.length,12)
for(const build of ['trial','scoped']){
  const set=rows.filter(r=>r.build===build)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [true,false]){
    const match=r=>r.folder===folder&&r.width===width&&r.linked===linked
    const r=set.find(match)
    assert.ok(r.reordered&&r.staleRejected&&Object.values(r.distinct).every(Boolean))
    assert.equal(r.described,build==='scoped'?9:0)
    assert.equal(deadlines.find(match).distinct,6)
  }
  console.log(build,set.reduce((sum,r)=>sum+r.described,0)+'/108 distinct descriptions, 12/12 stale proposals rejected')
}
console.log('scoped 72/72 earlier deadline pairs')
JS
