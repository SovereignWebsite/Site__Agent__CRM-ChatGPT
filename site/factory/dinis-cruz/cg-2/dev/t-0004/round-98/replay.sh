#!/usr/bin/env bash
# Run in a clean directory with the three public inputs listed in round 94.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round98
cp -R dev editor.html evidence.html round98/
cd round98
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title-preview}.mjs .
cp "$rounds"/round-87/shared.patch "$rounds"/round-88/pointer.patch "$rounds"/round-89/switch.patch .
cp "$rounds"/round-90/fields.patch "$rounds"/round-91/{prepare.sh,newlines.patch} .
bash prepare.sh
mkdir named short
cp -R revised/crm named/
for p in "$rounds"/round-92/{collapse,clear}.patch "$rounds"/round-93/grouped.patch \
  "$rounds"/round-94/due.patch "$rounds"/round-95/labels.patch \
  "$rounds"/round-96/scope.patch "$rounds"/round-97/names.patch; do
  patch -d named --batch --forward --fuzz=0 -p1 <"$p"
done
cp -R named/crm short/
patch -d short --batch --forward --fuzz=0 -p1 <"$here/short.patch"
for d in named short; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
cp "$rounds"/round-95/unicode.mjs "$rounds"/round-96/contexts.mjs .
for p in "$rounds"/round-96/test.patch "$rounds"/round-97/checks.patch "$here/checks.patch"; do
  patch --batch --forward --fuzz=0 -p1 <"$p"
done
node unicode.mjs >buttons.jsonl
sed -e '/^  grouped:/d' -e 's/dated/short/g;s/657b4d6fcab433ba/9f567abe344bfa20/g;s/aca9459176dc4547/7f7cc1eda8eb392c/g' \
  "$rounds"/round-94/dates.mjs >deadlines.mjs
node deadlines.mjs >deadlines.jsonl
node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
const rows=read('buttons.jsonl'), deadlines=read('deadlines.jsonl')
assert.equal(rows.length,24)
assert.equal(deadlines.length,12)
for(const build of ['named','short']){
  const set=rows.filter(r=>r.build===build)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [true,false]){
    const match=r=>r.folder===folder&&r.width===width&&r.linked===linked
    const r=set.find(match)
    assert.ok(r.inserted&&r.oldPathRejected&&r.reordered&&r.staleRejected)
    assert.ok(Object.values(r.distinct).every(Boolean))
    assert.equal(r.buttons,6)
    assert.equal(deadlines.find(match).distinct,6)
  }
  console.log(build, set.length*3+'/36 unique button lists,',set.length+'/12 insertions and old path rejections')
}
console.log('short 72/72 earlier deadline pairs')
JS
