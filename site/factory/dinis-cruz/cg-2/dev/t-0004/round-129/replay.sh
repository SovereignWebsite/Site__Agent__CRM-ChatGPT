#!/usr/bin/env bash
# Run beside a completed round128/ directory, on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round128
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi

verify() {
  [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected revision of $1" >&2; exit 1; }
}
verify "$base/dev/tool/crm/vault-app/app.html" b5d10a97baf1a6cf29bd22f078d5a4a29405ab3f
verify "$base/dev/main-view.mjs" 2a05d7b8232edd6822ef7ecd2d3461e563fda06d
verify "$base/dev/local.mjs" a8f8a7146a43c1f59cc71b5ea6ad066ce78674e0
verify "$here/../round-128/phone.mjs" 21b6d1d9bb2b21b05915a11bab9d4f11a2b33fcd
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" caa5dd3c2a445c950ec02ee1d4003dc3021bd741
fi
mkdir round129
cd round129
variant() (
  label=$1
  sourceDir=$base/$2
  shift 2
  mkdir "$label"
  cd "$label"
  cp -R "$sourceDir"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$here/return.mjs" .
  patch --batch --forward --fuzz=0 -p1 <"$here/runner.patch"
  if [[ "$label" != control ]]; then
    (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/return.patch")
  fi
  node tool/crm/vault-app/build.mjs vov main 2>build.log || { cat build.log; exit 1; }
  node offline.mjs --matrix "$@" | tee matrix.log
  [[ $(grep -c '^PASS ' matrix.log) == 32 ]]
)
variant control dev --original >control.log 2>&1 & jobsToCheck=("$!")
variant dev dev >dev.log 2>&1 & jobsToCheck+=("$!")
if [[ -d "$base/focus" ]]; then
  variant focus focus --long >focus.log 2>&1 & jobsToCheck+=("$!")
fi
failed=0
for pid in "${jobsToCheck[@]}"; do wait "$pid" || failed=1; done
if (( failed )); then echo 'Check the variant logs under round129/' >&2; exit 1; fi
for log in */matrix.log; do echo "$log checked $(grep -c '^PASS ' "$log") sessions"; done
cd dev
cp "$here/../round-128/phone.mjs" .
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
