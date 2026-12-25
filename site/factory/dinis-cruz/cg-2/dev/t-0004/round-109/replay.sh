#!/usr/bin/env bash
# Only run in a disposable directory. Never load a private vault.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
if [[ ! -d round108 ]]; then
  bash "$here/../round-108/replay.sh"
fi
mkdir round109
mkdir round109/{original,revised}
cp -R round108/revised/{dev,trial,copies.mjs,retry-fixture.cjs,title-preview.mjs,run-visible.mjs} round109/original/
cp "$here/spacing.mjs" round109/original/
cp -R round108/revised/{dev,retry-fixture.cjs,*.mjs,*.js} round109/revised/
mkdir round109/revised/trial
cp -R round106/focus/crm round109/revised/trial/
cp "$here"/{spacing.mjs,spacing-note.mjs,spacing-note.test.mjs} round109/revised/
cd round109
(
  cd original
  node spacing.mjs
  node run-spacing.mjs focus original >../before.jsonl
)
(
  cd revised
  patch --batch --fuzz=0 --forward -p1 <"$here/preview.patch"
  node --test *.test.mjs
  node prepare.mjs
  (cd trial && node crm/vault-app/build.mjs vov vov)
  node practice.mjs
  node visible.mjs
  node spacing.mjs
  node run-spacing.mjs focus revised >../after.jsonl
  node compare.mjs
  node run-compare.mjs focus fixed >../corrections.jsonl
  node run-visible.mjs focus >../returns.jsonl
)
node - <<'JS'
const assert=require('node:assert/strict')
for(const [name,gaps] of [['before',0],['after',1],['corrections',5],['returns',3]]){
  const rows=require('node:fs').readFileSync(name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(rows.length,18)
  assert.equal(new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
  for(const row of rows)assert.equal(row.gaps.length,gaps)
  console.log(name,rows.length,'configurations passed')
}
JS
