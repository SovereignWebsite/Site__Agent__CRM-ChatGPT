#!/usr/bin/env bash
# Inputs are a disposable dev/ checkout and the pinned PR 19 app.html beside it.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
previous="$here/../round-110"
[[ $(git hash-object dev/crm/vault-app/app.html) == 7c35e210c77e029f7b314dcc6408b3c2ad97c535 ]] || { echo 'Unexpected dev viewer'; exit 1; }
[[ $(git hash-object pr19.html) == 97656dea8c28e3f2973c787d22fbecfc5992b9f5 ]] || { echo 'Unexpected PR 19 viewer'; exit 1; }
mkdir round111
for build in base combined; do
  dest=round111/$build
  mkdir -p "$dest"/dev/crm/{llm,model,site/demo,vault-app}
  for path in llm/{llm,panel,agent,tools}.mjs model/crm.mjs site/demo/twin.json vault-app/{admin.html,app.html,build.mjs}; do
    cp "dev/crm/$path" "$dest/dev/crm/$path"
  done
  if [[ $build == combined ]]; then cp pr19.html "$dest/dev/crm/vault-app/app.html"; fi
  (
    cd "$dest"
    bash "$previous/assemble.sh"
    cd round110-base
    cp "$previous/retry.mjs" .
    patch --batch --fuzz=0 --forward -p1 <"$previous/read.patch"
    if [[ $build == combined ]]; then patch --batch --fuzz=0 --forward -p1 <"$here/assets.patch"; fi
    cp focus/crm/vault-app/app.html trial/crm/vault-app/
    node prepare.mjs
    (cd trial && node crm/vault-app/build.mjs vov vov)
    node visible.mjs
  )
done
cmp round111/{base,combined}/round110-base/trial/vov/crm-ui/app.js
cmp round111/{base,combined}/round110-base/trial/vov/loader/index.html
