#!/usr/bin/env bash
# Run in a disposable directory containing a Tool checkout named dev.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round102
mkdir -p round102/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round102/dev/crm/$path"
done
cd round102
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$rounds"/round-101/{title-preview.mjs,viewer.mjs,coverage.test.mjs} .
cp "$here"/source.test.mjs .
patch --batch --forward --fuzz=0 -p1 <"$here/source.patch"
patch --batch --forward --fuzz=0 -p1 <"$here/recovery.patch"
node --test title.test.mjs coverage.test.mjs source.test.mjs
(cd dev && node crm/vault-app/build.mjs vov vov)
node viewer.mjs
