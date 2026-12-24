#!/usr/bin/env bash
# Run in a disposable directory containing a Tool checkout named dev.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round106
mkdir -p round106/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round106/dev/crm/$path"
done
cd round106
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$rounds"/round-101/{title-preview.mjs,coverage.test.mjs} .
cp "$rounds"/round-102/source.test.mjs .
patch --batch --forward --fuzz=0 -p1 <"$rounds/round-102/source.patch"
cp "$rounds"/round-103/refs.test.mjs .
cp "$rounds/round-104/check.mjs" .
patch --batch --forward --fuzz=0 -p1 <"$rounds/round-105/keys.patch"
mkdir fixed focus
cp -R dev/crm fixed/
(
  cd fixed
  patch --batch --forward --fuzz=0 -p1 <"$rounds/round-103/identity.patch"
  patch --batch --forward --fuzz=0 -p1 <"$rounds/round-104/reopen.patch"
)
cp -R fixed/crm focus/
(cd focus && patch --batch --forward --fuzz=0 -p1 <"$rounds/round-105/focus.patch")
patch --batch --forward --fuzz=0 -p1 <"$here/review.patch"
patch --batch --forward --fuzz=0 -p1 <"$here/guard.patch"
cp "$here/review.test.mjs" .
(cd focus && node crm/vault-app/build.mjs vov vov)
node --test title.test.mjs coverage.test.mjs source.test.mjs refs.test.mjs review.test.mjs
node check.mjs focus >results.jsonl
node - <<'JS'
const assert = require('node:assert/strict')
const rows = require('node:fs').readFileSync('results.jsonl','utf8').trim().split('\n').map(JSON.parse)
const cases = new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/')))
assert.equal(rows.length,18)
assert.equal(cases.size,18)
for(const field of ['returns','expired']){
  const total=rows.reduce((n,row)=>n+row[field],0)
  assert.equal(total,field==='returns'?54:126)
  console.log(field,total)
}
JS
