#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/navigation.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-148" && sha256sum -c <<'HASH'
74aa9259be2c175d5c82a2d60e3312e239899f13c1fc4c94662cefb76aad242a  run.sh
6b73af45a3c5374181aab91ee89a1b576ac66dbfc3f4bf99440b43741d4998ae  pending.patch
8a1d3370b9e64905a8db17f9ab8088cf6c71dba7c10375901d4d22ac1ee84d51  check.mjs
HASH
)
cp -R "$here/../"round-{144,145,146,147,148} "$tmp/"
trial="$tmp/round-148"
if [[ ${1:-} == --previous ]]; then
  export PRIOR_NAV=1
  shift
else
  export PRIOR_NAV=0
  cat "$here/navigation.patch" >> "$trial/pending.patch"
fi
if [[ ${1:-} == --recover ]]; then
  shift
  export TEST_RECOVERY=1
  cat "$here/recovery.patch" >> "$trial/pending.patch"
else
  export TEST_RECOVERY=0
fi
if [[ ${1:-} == --keyboard ]]; then
  shift
  # Navigation can now settle later than the local dismissal.
  sed -i "/if(cancelled){/a\\      if(mode==='leave') await target.waitFor()" "$trial/check.mjs"
elif [[ ${1:-} != --replay && ${1:-} != --capture ]]; then
  cp "$here/check.mjs" "$trial/check.mjs"
fi
bash "$trial/run.sh" "$@"
