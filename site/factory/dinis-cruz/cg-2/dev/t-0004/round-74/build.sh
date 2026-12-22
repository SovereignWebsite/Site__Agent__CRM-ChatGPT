#!/usr/bin/env bash
# Run in an empty working directory with the inputs listed in README.md.
set -euo pipefail
for target in replay held stop both guarded; do
  if [[ -e "$target" || -L "$target" ]]; then echo "$target already exists" >&2; exit 1; fi
done
for module in agent panel; do
  cmp "source/crm/llm/$module.mjs" "source/site/app/$module.mjs"
done
for target in replay held stop both guarded; do
  mkdir "$target"
  cp -R source/crm source/site "$target/"
  mkdir -p "$target/crm/team/keys"
  if [[ -n "$(ls -A "$target/crm/team/keys")" ]]; then
    mv "$target/crm/team/keys" "$target/unused-public-keys"
    mkdir "$target/crm/team/keys"
  fi
  if [[ "$target" == stop || "$target" == both || "$target" == guarded ]]; then
    patch --fuzz=0 -p1 -d "$target" <cancel.patch
  fi
  if [[ "$target" == held || "$target" == both || "$target" == guarded ]]; then
    patch --fuzz=0 -p1 -d "$target" <held.patch
  fi
  if [[ "$target" == guarded ]]; then
    patch --fuzz=0 -p1 -d "$target" <busy.patch
  fi
  (
    cd "$target"
    cp crm/llm/{agent,panel}.mjs site/app/
    node crm/vault-app/build.mjs vov vov
    node --test crm/tests/{agent,agent-tools,task-tools,task-proposal-path,llm,task-evidence,tasks-board}.test.mjs
  )
done
patch --fuzz=0 -p1 <expiry.patch
patch --fuzz=0 -p1 <first.patch
