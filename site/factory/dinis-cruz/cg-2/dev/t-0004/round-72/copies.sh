#!/usr/bin/env bash
# Use three trusted source exports in a fresh directory. No remote operations.
set -euo pipefail
for d in minimal annotated combined.cjs; do
  if [[ -e "$d" || -L "$d" ]]; then echo "$d already exists" >&2; exit 1; fi
done
for d in dev greeting replay; do
  test -f "$d/crm/llm/panel.mjs"
done
cp -R greeting minimal
mkdir -p minimal/crm/team/keys
if [[ -n "$(ls -A minimal/crm/team/keys)" ]]; then
  mv minimal/crm/team/keys minimal/unused-public-keys
  mkdir minimal/crm/team/keys
fi
for f in crm/vault-app/app.html crm/llm/panel.mjs; do
  diff -U1 --label a/"$f" --label b/"$f" dev/"$f" replay/"$f" >minimal/replay.diff || test $? = 1
  patch -d minimal --fuzz=0 -p1 <minimal/replay.diff
done
for change in greeting stop held; do
  patch -d minimal --fuzz=0 -p1 <"$change.patch"
done
cp -R minimal annotated
patch -d annotated --fuzz=0 -p1 <history.patch
# Keep PR 21's attribution and busy tests. Use PR 22's longer keyboard sequence.
node <<'JS'
const {readFileSync,writeFileSync}=require('node:fs')
const read=d=>readFileSync(d+'/crm/tests/browser-vault-app-agent.cjs','utf8')
const a=read('greeting'),b=read('replay')
const begin=a.indexOf("    await p.click('.ask-replay-btn');")
const incoming=b.indexOf("    const replay =")
const end="    await p.click('.ask-export-btn');"
if(begin<0||incoming<0||a.indexOf(end)<=begin||b.indexOf(end)<=incoming)throw Error('Check test revisions')
const suite=a.slice(0,begin)+b.slice(incoming,b.indexOf(end))+a.slice(a.indexOf(end))
writeFileSync('combined.cjs',suite.replace('await chromium.launch()', 'await chromium.launch({executablePath:process.env.CHROMIUM})'),{flag:'wx'})
JS
for d in minimal annotated; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
  node combined.cjs "$d/vov/crm-ui/index.html"
done
