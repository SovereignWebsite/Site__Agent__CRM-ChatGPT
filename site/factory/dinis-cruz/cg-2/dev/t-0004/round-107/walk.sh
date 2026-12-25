#!/usr/bin/env bash
# Continue from the disposable round 106 replay in this directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir round107
cp -R round106/{dev,check.mjs,copies.mjs,retry-fixture.cjs,title-preview.mjs} round107/
mkdir round107/trial
cp -R round106/focus/crm round107/trial/
cp "$here"/{prepare.mjs,reopen.js,visible.mjs,practice.mjs} round107/
cd round107
node prepare.mjs
(cd trial && node crm/vault-app/build.mjs vov vov)
node practice.mjs
node visible.mjs
node run-visible.mjs focus >results.jsonl
node - <<'JS'
const assert = require('node:assert/strict')
const rows = require('node:fs').readFileSync('results.jsonl','utf8').trim().split('\n').map(JSON.parse)
assert.equal(rows.length,18)
assert.equal(new Set(rows.map(r=>[r.folder,r.width,r.surface].join('/'))).size,18)
const gaps=rows.flatMap(r=>r.gaps)
assert.equal(gaps.length,54)
console.log('Visible returns',gaps.length,'Minimum clearances above and below',...[0,1].map(i=>Math.min(...gaps.map(g=>g[i]))))
JS
