#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/references.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-152" && sha256sum -c <<'HASH'
6c76fff31aa3e86ffdae974f5fb7dbe3bde5b9877e7110ddb4aa2f5fb8c2aa12  check.mjs
74ccf416b1fc1d2229fd3d9ba64a215f4e8a8a9987369828478a712038e794dd  evidence.mjs
d3a1a41ea898c3e4ea79f38f703afc4dcf2a2332516dda71592dce87948370ce  run.sh
HASH
)
cp "$here/../round-152/"{run.sh,check.mjs,evidence.mjs} "$tmp/"
export CUES=1 SAMPLE=''
if [[ ${1:-} == --previous ]]; then
  export CUES=0
  shift
else
  patch -d "$tmp" --batch --fuzz=0 -p1 <"$here/evidence.patch"
fi
if [[ ${1:-} == --sample ]]; then
  export SAMPLE="$PWD/evidence-$CUES.html"
  shift
fi
patch -d "$tmp" --batch --fuzz=0 -p1 <"$here/check.patch"
bash "$tmp/run.sh" "$@"
