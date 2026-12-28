#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/preview.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-145" && sha256sum -c <<'HASH'
c2d99204675470af044a0e203973ac020d53ae0e563838375fdfd37bfc5d6c25  lifetime.mjs
0fda96098ee548af6ff47b8708dae1b82e1384039370f5d8b85b54f1d0cf7956  run.sh
83097216b09d49b7215bcdb3c3f8dc2255538160ba8ade7cb3cdc7d2474d921a  setup.mjs
248936c157f39bddf9b31cce3846bebc06ef8d6fb4562036c681dd941c5fffec  test.mjs
HASH
)
ln -s "$here/../round-144" "$tmp/round-144"
mkdir "$tmp/trial"
cp "$here/../round-145/"{run.sh,lifetime.mjs,setup.mjs,test.mjs} "$tmp/trial/"
if [[ ${1:-} != --previous ]]; then
  patch --batch --fuzz=0 -d "$tmp/trial" -p1 < "$here/visit.patch"
fi
if [[ ${1:-} == --replay ]]; then
  shift
else
  cp "$here/check.mjs" "$tmp/trial/test.mjs"
fi
bash "$tmp/trial/run.sh" "$@"
