#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round116
if [[ ! -d $base ]]; then bash "$here/../round-116/replay.sh"; fi
[[ $(git hash-object "$base/reopen.js") == bc68dec8c1ef34580cbaeb04fb7646d77a72861a ]]
[[ $(git hash-object "$base/practice.mjs") == 47f5ff06cadbf3e704f26160d0bfc70e23bc95c7 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round117
for mode in before after; do
  mkdir "round117/$mode"
  cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} "round117/$mode/"
  cp "$here/pair.mjs" "round117/$mode/"
  (
    cd "round117/$mode"
    if [[ $mode == after ]]; then
      patch --batch --fuzz=0 --forward -p1 <"$here/reference.patch"
      node --test *.test.mjs
    fi
    node practice.mjs
    node practice.mjs board
    node pair.mjs "$mode" >"../$mode.jsonl"
  )
done
cd round117/after
node download.mjs
node readback.mjs
node visibility.mjs after >../visibility.jsonl
node rotate.mjs after >../rotate.jsonl
cd ..
node - <<'JS'
const assert=require('node:assert/strict')
const rows=name=>require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
for(const mode of ['before','after']){
  const pairs=rows(mode)
  assert.equal(pairs.length,16)
  assert.equal(new Set(pairs.map(r=>[r.root,r.width,r.revision].join('/'))).size,16)
  console.log(mode,pairs.filter(r=>r.names===2 && r.results===2).length+'/16 distinct filenames and results')
}
for(const [name,key,count] of [['visibility','controls',80],['rotate','stops',32]]){
  const flags=rows(name).flatMap(r=>r[key])
  assert.equal(flags.length,count)
  assert.ok(flags.every(Boolean))
  console.log(name,count,'visible')
}
JS
