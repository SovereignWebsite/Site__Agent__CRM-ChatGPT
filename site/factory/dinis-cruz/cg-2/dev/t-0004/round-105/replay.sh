#!/usr/bin/env bash
# Run in a disposable directory containing a Tool checkout named dev.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round105
mkdir -p round105/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round105/dev/crm/$path"
done
cd round105
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$rounds"/round-101/{title-preview.mjs,coverage.test.mjs} .
cp "$rounds"/round-102/source.test.mjs .
patch --batch --forward --fuzz=0 -p1 <"$rounds/round-102/source.patch"
cp "$rounds"/round-103/refs.test.mjs .
cp "$rounds/round-104/check.mjs" .
patch --batch --forward --fuzz=0 -p1 <"$here/keys.patch"
mkdir fixed focus
cp -R dev/crm fixed/
(
  cd fixed
  patch --batch --forward --fuzz=0 -p1 <"$rounds/round-103/identity.patch"
  patch --batch --forward --fuzz=0 -p1 <"$rounds/round-104/reopen.patch"
)
cp -R fixed/crm focus/
(cd focus && patch --batch --forward --fuzz=0 -p1 <"$here/focus.patch")
for build in fixed focus; do
  (cd "$build" && node crm/vault-app/build.mjs vov vov)
done
node --test title.test.mjs coverage.test.mjs source.test.mjs refs.test.mjs
for build in fixed focus; do
  node check.mjs "$build" >"$build.jsonl"
  test "$(wc -l <"$build.jsonl")" -eq 18
  echo "Verified 18 cases for $build"
done
