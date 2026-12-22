#!/usr/bin/env bash
# Only trusted public source exports. Run outside a checkout in a fresh directory.
set -euo pipefail
for d in dev greeting replay; do
  test -f "$d/crm/llm/panel.mjs"
  if [[ -L "$d" || -n "$(find "$d/crm" -type l -print -quit)" ]]; then
    echo "Use independent regular files for $d" >&2
    exit 1
  fi
done
for d in pair held inspect status recent design.diff; do
  if [[ -e "$d" || -L "$d" ]]; then echo "$d already exists" >&2; exit 1; fi
done
for f in crm/llm/panel.mjs crm/site/style.css crm/vault-app/app.html; do
  diff -U1 --label a/"$f" --label b/"$f" dev/"$f" replay/"$f" >>design.diff || test $? = 1
done
mkdir pair
cp -R greeting/crm pair/
patch -d pair --fuzz=0 -p1 <design.diff
cp -R pair held
patch -d held --fuzz=0 -p1 <cancel.patch
patch -d held --fuzz=0 -p1 <held.patch
cp -R held inspect
patch -d inspect --fuzz=0 -p1 <inspect.patch
cp -R inspect status
patch -d status --fuzz=0 -p1 <status.patch
cp -R status recent
patch -d recent --fuzz=0 -p1 <recent.patch
for d in status recent; do
  (
    cd "$d"
    node crm/scripts/publish-app.mjs --app web
    node crm/scripts/publish-app.mjs --app web --check
    cmp crm/llm/panel.mjs web/panel.mjs
    cmp crm/llm/agent.mjs web/agent.mjs
    mkdir vault
    cp -R crm vault/
    mv vault/crm/team/keys vault/unused
    mkdir vault/crm/team/keys
    (cd vault && node crm/vault-app/build.mjs vov ../vov)
    node --test crm/tests/{agent,agent-tools,task-tools,task-proposal-path,llm,task-evidence,tasks-board}.test.mjs
  )
done
