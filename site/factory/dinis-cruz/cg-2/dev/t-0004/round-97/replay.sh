#!/usr/bin/env bash
# Start in the round96 directory produced by the preceding replay.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir round97
cp -R scoped dev copies.mjs title-preview.mjs retry-fixture.cjs unicode.mjs contexts.mjs deadlines.mjs round97/
cd round97
mkdir named
cp -R scoped/crm named/
patch -d named --batch --forward --fuzz=0 -p1 <"$here/names.patch"
(cd named && node crm/vault-app/build.mjs vov vov)
patch --batch --forward --fuzz=0 -p1 <"$here/checks.patch"
node unicode.mjs >buttons.jsonl
sed 's/scoped/named/g;s/28f00c88a1f4e837/8e385755b07d3ef5/g;s/a71d244aa2f4140b/097f1beedfc522b3/g' deadlines.mjs >named-deadlines.mjs
node named-deadlines.mjs >deadlines.jsonl
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const rows=read('buttons.jsonl'), deadlines=read('deadlines.jsonl')
assert.equal(rows.length,24)
assert.equal(deadlines.length,12)
for(const build of ['scoped','named']){
  const set=rows.filter(r=>r.build===build)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [true,false]){
    const match=r=>r.folder===folder&&r.width===width&&r.linked===linked
    const r=set.find(match)
    assert.ok(r.reordered&&r.staleRejected&&Object.values(r.distinct).every(Boolean))
    assert.equal(r.buttons,build==='named'?6:0)
    assert.equal(deadlines.find(match).distinct,6)
  }
  console.log(build,set.reduce((sum,r)=>sum+r.buttons,0)+'/72 distinct button pairs,',
    set.length+'/12 spelling changes and',set.length+'/12 evidence corrections rejected stale bases')
}
console.log('named 72/72 earlier deadline pairs')
JS
