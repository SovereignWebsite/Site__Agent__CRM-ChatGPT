#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round114/after
if [[ ! -d $base ]]; then bash "$here/../round-114/replay.sh"; fi
[[ $(git hash-object "$base/reopen.js") == 02d980f66f5ecf743c95f5df59b3369105558c3e ]]
[[ $(git hash-object "$base/practice.mjs") == 6f8de7f3b03cbce1a3d066ea944b3507977246c0 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round115
for mode in before after; do
  mkdir "round115/$mode"
  cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} "round115/$mode/"
  cp "$here/rotate.mjs" "round115/$mode/"
  (
    cd "round115/$mode"
    if [[ $mode == after ]]; then
      patch --batch --fuzz=0 --forward -p1 <"$here/resize.patch"
      node --test *.test.mjs
    fi
    node practice.mjs
    node practice.mjs board
    node rotate.mjs "$mode" >"../$mode.jsonl"
    if [[ $mode == after ]]; then
      node download.mjs
      node visibility.mjs after >../visibility.jsonl
    fi
  )
done
cd round115
node - <<'JS'
const assert=require('node:assert/strict')
const read=name=>require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
for(const mode of ['before','after']){
  const rows=read(mode)
  assert.equal(rows.length,8)
  assert.equal(new Set(rows.map(r=>[r.root,r.width,r.scale].join('/'))).size,8)
  console.table(rows.map(({root,width,scale,landscape:{nav,top},stops})=>({root,width,scale,nav,top,stops})))
  console.log(mode,rows.flatMap(r=>r.stops).filter(Boolean).length+'/32 visible after resize')
}
const controls=read('visibility').flatMap(r=>r.controls)
assert.equal(controls.filter(Boolean).length,80)
console.log('80/80 original keyboard stops visible')
JS
