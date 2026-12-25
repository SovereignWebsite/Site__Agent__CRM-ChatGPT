#!/usr/bin/env bash
# Assemble the pinned baseline once without running previous browser matrices.
set -euo pipefail
rounds=$(cd "$(dirname "$0")/.." && pwd)
mkdir round110-base
mkdir -p round110-base/dev/crm/{llm,model,site/demo,team/keys,vault-app}
for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
  cp "dev/crm/$path" "round110-base/dev/crm/$path"
done
cd round110-base
apply_copy_patch() {
  patch --batch --forward --fuzz=0 -p1 <"$rounds/round-$1/$2.patch"
}
mkdir focus trial
cp -R dev/crm focus/
(
  cd focus
  apply_copy_patch 103 identity
  apply_copy_patch 104 reopen
  apply_copy_patch 105 focus
)
cp -R focus/crm trial/
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title.test}.mjs .
cp "$rounds"/round-78/title-preview.mjs old.mjs
cp "$rounds"/round-101/{title-preview.mjs,coverage.test.mjs} .
cp "$rounds"/round-102/source.test.mjs "$rounds"/round-103/refs.test.mjs .
cp "$rounds"/round-104/check.mjs "$rounds"/round-106/review.test.mjs .
cp "$rounds"/round-107/{prepare.mjs,reopen.js,visible.mjs,practice.mjs} .
cp "$rounds"/round-108/{compare.mjs,validation.test.mjs} .
cp "$rounds"/round-109/{spacing.mjs,spacing-note.mjs,spacing-note.test.mjs} .
apply_copy_patch 102 source
apply_copy_patch 105 keys
apply_copy_patch 106 review
apply_copy_patch 106 guard
apply_copy_patch 108 validation
apply_copy_patch 109 preview
node prepare.mjs
(cd trial && node crm/vault-app/build.mjs vov vov)
node visible.mjs
