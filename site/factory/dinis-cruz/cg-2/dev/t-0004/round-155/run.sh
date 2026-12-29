#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/handover.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-154" && sha256sum -c <<'HASH'
1db5625f50b4fcd2ae76a4f73979ad2386f36e1abb83d5184afd25447c82e01a  comparison.patch
8a90f62830f81fde17ea679efc08ac7dee86becfce72a4392d0a065e8ba0b5b9  replay.mjs
259310841b9555519c94d99c8b0301b5a541e5162057a14da1c5ccd5ed555c65  run.sh
e0d3acea1a10c03592e65d663c4e0ebd590cb9e6d42e2ce16ef2f196960eb26e  sample.mjs
HASH
)
cp -R "$here/../"round-{152,153,154} "$tmp/"
trial="$tmp/round-154"
export HANDOVER=1
if [[ ${1:-} == --previous ]]; then
  export HANDOVER=0
  shift
else
  cat "$here/handover.patch" >> "$trial/comparison.patch"
fi
patch --batch --fuzz=0 -d "$trial" -p1 <"$here/replay.patch"
patch --batch --fuzz=0 -d "$trial" -p1 <"$here/sample.patch"
sed -i 's/reference-refresh-$REFINED/handover-$HANDOVER/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
