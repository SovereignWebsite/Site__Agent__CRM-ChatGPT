#!/usr/bin/env bash
# Run in a disposable directory containing a Tool checkout named dev.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round101
mkdir -p round101/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round101/dev/crm/$path"
done
cd round101
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$here"/{title-preview.mjs,viewer.mjs,coverage.test.mjs} .
node --test title.test.mjs coverage.test.mjs
(cd dev && node crm/vault-app/build.mjs vov vov)
node viewer.mjs
