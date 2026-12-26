#!/usr/bin/env bash
# Run beside a completed round129/ directory, on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round129
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi

verify() {
  [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected revision of $1" >&2; exit 1; }
}
verify "$base/dev/tool/crm/vault-app/app.html" 0e82a8552621bd771e5d73509d00cc3c687fd894
verify "$base/dev/main-view.mjs" c63071ccc1323cef5937ba5f52eb4031b3a081ea
verify "$base/dev/local.mjs" a8f8a7146a43c1f59cc71b5ea6ad066ce78674e0
verify "$base/dev/phone.mjs" 4437229ae9cc4a120ae8df0c616d48b6ea35b67e
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" 59eff0a925362ea79654ec8f6853b6807fc9f7bb
fi
mkdir round130
cd round130
variant() (
  label=$1
  sourceDir=$base/$2
  shift 2
  mkdir "$label"
  cd "$label"
  cp -R "$sourceDir"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$here/preview.mjs" .
  patch --batch --forward --fuzz=0 -p1 <"$here/runner.patch"
  if [[ "$label" != control ]]; then
    (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/preview.patch")
  fi
  node tool/crm/vault-app/build.mjs vov main 2>build.log || { cat build.log; exit 1; }
  node offline.mjs --matrix "$@" | tee matrix.log
  [[ $(grep -c '^PASS ' matrix.log) == 32 ]]
)
variant control dev --prior >control.log 2>&1 & jobsToCheck=("$!")
variant dev dev >dev.log 2>&1 & jobsToCheck+=("$!")
if [[ -d "$base/focus" ]]; then
  variant focus focus --long >focus.log 2>&1 & jobsToCheck+=("$!")
fi
failed=0
for pid in "${jobsToCheck[@]}"; do wait "$pid" || failed=1; done
if (( failed )); then echo 'Check the variant logs under round130/' >&2; exit 1; fi
for log in */matrix.log; do echo "$log checked $(grep -c '^PASS ' "$log") sessions"; done
cd dev
patch --batch --forward --fuzz=0 -p1 <"$here/phone.patch"
node phone.mjs
cp -R "$base/dev"/{trial,reopen.js,prior.js} .
node --test *.test.mjs
node practice.mjs
node practice.mjs board
if (( $# )); then
  node local.mjs | tee local.log
  [[ $(grep -c '^PASS ' local.log) == 20 ]]
  if [[ -f "$base/dev/report.html" ]]; then
    cp "$base/dev/report.html" .
    node check.mjs observations.json
  fi
  if [[ -f "$base/dev/observations.json" ]]; then cmp observations.json "$base/dev/observations.json"; fi
fi
