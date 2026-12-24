#!/usr/bin/env bash
# Start with the three public inputs listed in round 94 in a new directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
bash "$here/../round-94/replay.sh"
cd replay
cp "$here/unicode.mjs" .
mkdir trial
cp -R dated/crm trial/
patch -d trial --batch --forward --fuzz=0 -p1 <"$here/labels.patch"
(cd trial && node crm/vault-app/build.mjs vov vov)
node unicode.mjs >unicode.jsonl
# Replay the unchanged deadline assertions on the new assets.
sed -e '/^  grouped:/d' -e 's/dated/trial/g;s/657b4d6fcab433ba/e047b3bed51afb41/g;s/aca9459176dc4547/b753616e304599ca/g' dates.mjs >original.mjs
node original.mjs >original.jsonl
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const rows=read('unicode.jsonl'), original=read('original.jsonl')
assert.equal(rows.length,24)
assert.equal(original.length,12)
for(const build of ['dated','trial']){
  const set=rows.filter(row=>row.build===build)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [true,false]){
    const match=r=>r.folder===folder&&r.width===width&&r.linked===linked
    const r=set.find(match)
    assert.ok(r.reordered&&r.staleRejected)
    assert.equal(original.find(match).distinct,6)
  }
  const count=keys=>set.reduce((sum,r)=>sum+keys.filter(k=>r.distinct[k]).length,0)
  console.log(build,count(['accent','ring','hangul'])+'/36 equivalent pairs,',
    count(['literalDate'])+'/12 literal dates,',set.length+'/12 stale proposals rejected')
}
console.log('trial 72/72 earlier pairs')
JS
