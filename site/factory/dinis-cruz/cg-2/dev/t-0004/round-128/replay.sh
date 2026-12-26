#!/usr/bin/env bash
# Use the disposable parent of a completed round 127 build.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round127
if [[ $# == 1 && $1 == --sgit ]]; then
  export SGIT=${SGIT:-$(command -v sgit)}
  [[ -x "$SGIT" && "$SGIT" = /* ]] || exit 1
elif (( $# )); then exit 2; fi

[[ $(git hash-object "$base/tool/crm/vault-app/app.html") == 7c35e210c77e029f7b314dcc6408b3c2ad97c535 ]]
[[ $(git hash-object "$base/main-view.mjs") == ac4f67df91d98c728f452ee2510e3b008414dd6c ]]
[[ $(git hash-object "$base/offline.mjs") == 6698323089e0f1be40faa3dc06a6302f534f6af4 ]]
[[ $(git hash-object "$base/host.cjs") == 7f7ec1892e64622923d142b24b68399f53f804b5 ]]
[[ $(git hash-object "$base/local.mjs") == a8f8a7146a43c1f59cc71b5ea6ad066ce78674e0 ]]
if [[ -n ${APP25:-} ]]; then
  [[ "$APP25" = /* && $(git hash-object "$APP25") == badd227aebbfd589540eb29acfa77ed65859b338 ]]
fi
mkdir round128
cd round128
run_variant() (
  label=$1
  shift
  mkdir "$label"
  cd "$label"
  cp -R "$base"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$here/interaction.mjs" .
  patch --batch --forward --fuzz=0 -p1 <"$here/checks.patch"
  if [[ $label == focus* ]]; then cp "$APP25" tool/crm/vault-app/app.html; fi
  if [[ $label != *-control ]]; then
    (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/viewer.patch")
  fi
  node tool/crm/vault-app/build.mjs vov main 2>build.log || { cat build.log; exit 1; }
  node offline.mjs --matrix "$@" | tee matrix.log
  [[ $(grep -c '^PASS ' matrix.log) == 32 ]]
)
run_variant dev-control --control
run_variant dev
if [[ -n ${APP25:-} ]]; then
  run_variant focus-control --control --long
  run_variant focus --long
fi
cd dev
cp -R "$base"/{trial,reopen.js,prior.js} .
node --test *.test.mjs
node practice.mjs
node practice.mjs board
if (( $# )); then
  node local.mjs | tee local.log
  [[ $(grep -c '^PASS ' local.log) == 20 ]]
  if [[ -f "$base/report.html" ]]; then
    cp "$base/report.html" .
    node check.mjs observations.json
  fi
  if [[ -f "$base/observations.json" ]]; then cmp observations.json "$base/observations.json"; fi
fi
