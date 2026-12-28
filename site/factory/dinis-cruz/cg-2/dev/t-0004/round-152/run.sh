#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/evidence.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
src=${1:?Tool dev checkout required}/crm
verify "$src/vault-app/app.html" 7c35e210c77e029f7b314dcc6408b3c2ad97c535
verify "$src/vault-app/build.mjs" b36344820229cabe2512a7be94b233e2842161ca
verify "$src/model/crm.mjs" 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
verify "$src/tests/browser-vault-app-vov.cjs" 89a7312c8749321c537c28c26f33eb5acf7f11e3
mkdir -p "$tmp/crm"/{team/keys,vault-app,site/demo,model,llm}
cp "$src"/vault-app/{admin.html,build.mjs} "$tmp/crm/vault-app/"
cp "$src"/model/crm.mjs "$tmp/crm/model/"
cp "$src"/llm/{llm,panel,tools,agent}.mjs "$tmp/crm/llm/"
cp "$src"/site/demo/twin.json "$tmp/crm/site/demo/"
sed -n '/^function host(/,/^}$/p' "$src/tests/browser-vault-app-vov.cjs" >"$tmp/host.cjs"
echo 'module.exports = host' >>"$tmp/host.cjs"
verify "$tmp/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
cp "$here"/{check,evidence}.mjs "$tmp/"
cp "$src/vault-app/app.html" "$tmp/dev.html"
if [[ -n ${2:-} ]]; then
  verify "$2/crm/vault-app/app.html" badd227aebbfd589540eb29acfa77ed65859b338
  cp "$2/crm/vault-app/app.html" "$tmp/focus.html"
fi
cd "$tmp"
node check.mjs
