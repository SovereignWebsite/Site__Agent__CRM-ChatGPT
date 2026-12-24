#!/usr/bin/env bash
# Run in a disposable directory containing a Tool checkout named dev.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round104
mkdir -p round104/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round104/dev/crm/$path"
done
cd round104
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$rounds"/round-101/{title-preview.mjs,coverage.test.mjs} .
cp "$rounds"/round-102/source.test.mjs .
patch --batch --forward --fuzz=0 -p1 <"$rounds/round-102/source.patch"
cp "$rounds"/round-103/refs.test.mjs .
cp "$here/check.mjs" .
mkdir trial fixed
cp -R dev/crm trial/
(cd trial && patch --batch --forward --fuzz=0 -p1 <"$rounds/round-103/identity.patch")
cp -R trial/crm fixed/
(cd fixed && patch --batch --forward --fuzz=0 -p1 <"$here/reopen.patch")
for build in trial fixed; do
  (cd "$build" && node crm/vault-app/build.mjs vov vov)
done
node --test title.test.mjs coverage.test.mjs source.test.mjs refs.test.mjs
for build in trial fixed; do
  node check.mjs "$build" >"$build.jsonl"
  test "$(wc -l <"$build.jsonl")" -eq 18
  echo "$build passed 18 cases"
done
