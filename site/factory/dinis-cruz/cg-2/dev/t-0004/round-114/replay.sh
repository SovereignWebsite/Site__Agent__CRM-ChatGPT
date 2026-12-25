#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ ! -d round113 ]]; then bash "$here/../round-113/replay.sh"; fi
[[ $(git hash-object round113/reopen.js) == d36f28f0ecebfd7b92d43ec21226c70ef656538b ]]
[[ $(git hash-object round113/practice.mjs) == 6f8de7f3b03cbce1a3d066ea944b3507977246c0 ]]
mkdir round114
for mode in before after; do
  mkdir "round114/$mode"
  cp -R round113/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} "round114/$mode/"
  cp "$here/visibility.mjs" "round114/$mode/"
  (
    cd "round114/$mode"
    if [[ $mode == after ]]; then
      patch --batch --fuzz=0 --forward -p1 <"$here/visibility.patch"
      node --test *.test.mjs
    fi
    node practice.mjs
    node practice.mjs board
    if [[ $mode == after ]]; then node download.mjs; fi
    node visibility.mjs "$mode" >"../$mode.jsonl"
  )
done
cd round114
node - <<'JS'
const assert=require('node:assert/strict')
for(const mode of ['before','after']){
  const rows=require('node:fs').readFileSync(mode+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(new Set(rows.map(r=>[r.root,r.width,r.kind].join('/'))).size,16)
  const design=rows.filter(r=>r.kind==='design')
  const visible=rows.flatMap(r=>r.controls).filter(Boolean).length
  console.table(design.map(({root,width,nav,comparison,bottom,together})=>({root,width,nav,comparison,bottom,together})))
  console.log(mode,visible+'/80 visible stops,',design.filter(r=>r.together).length+'/8 full comparisons')
}
JS
