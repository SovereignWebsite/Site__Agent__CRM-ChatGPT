#!/usr/bin/env bash
# Start beside dev/crm, editor.html and evidence.html in a disposable directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir replay
cp -R dev editor.html evidence.html replay/
cd replay
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title-preview}.mjs .
cp "$rounds"/round-87/shared.patch "$rounds"/round-88/pointer.patch "$rounds"/round-89/switch.patch .
cp "$rounds"/round-90/fields.patch "$rounds"/round-91/{prepare.sh,newlines.patch} .
cp "$here"/{dates.mjs,due.patch} .
bash prepare.sh
mkdir grouped dated
cp -R revised/crm grouped/
for p in "$rounds"/round-92/{collapse,clear}.patch "$rounds"/round-93/grouped.patch; do
  patch -d grouped --batch --forward --fuzz=0 -p1 <"$p"
done
cp -R grouped/crm dated/
patch -d dated --batch --forward --fuzz=0 -p1 <due.patch
for d in grouped dated; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node dates.mjs >results.jsonl
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const rows=readFileSync('results.jsonl','utf8').trim().split('\n').map(line=>JSON.parse(line))
assert.equal(rows.length,24)
for(const build of ['grouped','dated']){
  const group=rows.filter(r=>r.build===build)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [true,false]){
    const r=group.find(g=>g.folder===folder&&g.width===width&&g.linked===linked)
    assert.equal(r.labels,14)
    assert.ok(Math.min(...r.noticeGap)>=6)
  }
  console.log(build,group.reduce((n,r)=>n+r.distinct,0)+'/72 pairs with distinct accessible names')
}
JS
