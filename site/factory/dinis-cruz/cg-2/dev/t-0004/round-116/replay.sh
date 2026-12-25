#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round115/after
if [[ ! -d $base ]]; then bash "$here/../round-115/replay.sh"; fi
[[ $(git hash-object "$base/reopen.js") == bbdc7a4d1fce1b6ab9a154a6c9caafc9669684a7 ]]
[[ $(git hash-object "$base/practice.mjs") == 6f8de7f3b03cbce1a3d066ea944b3507977246c0 ]]
[[ $(git hash-object "$base/check-download.mjs") == 6f9298298e0b82077e2c5b628294e752c4bcdcf6 ]]
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
mkdir round116
cp -R "$base"/{trial,dev,*.mjs,prior.js,reopen.js,retry-fixture.cjs} round116/
cp "$here/readback.mjs" round116/
cd round116
patch --batch --fuzz=0 --forward -p1 <"$here/compare.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node download.mjs
node readback.mjs
node visibility.mjs after >visibility.jsonl
node rotate.mjs after >rotate.jsonl
node - <<'JS'
const assert=require('node:assert/strict')
for(const [name,key,count] of [['visibility','controls',80],['rotate','stops',32]]){
  const rows=require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  const flags=rows.flatMap(r=>r[key])
  assert.equal(flags.length,count)
  assert.ok(flags.every(Boolean))
  console.log(name,count,'visible')
}
JS
