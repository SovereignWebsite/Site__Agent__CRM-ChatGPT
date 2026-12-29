#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/assignment.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-155" && sha256sum -c <<'HASH'
e49ffdbb6f6cfa27d27c6d4e7c92f7c9bceff109aadb73ff3748644b8fa7fc9c  handover.patch
d1a74465b72dc23d62695c4a674cbc7794b054d34f6b395e0c976dcc3b94e5ae  replay.patch
a7757d9a1873140c2bebe75c6b63c3e44dcdb706ca2d6dae7c9256f8131e074e  sample.patch
e7a1ae3b7abbcb251a60c4af2e660f32beb43774fb033fede792839ceaa20cb1  run.sh
HASH
)
export ASSIGNMENT=1
if [[ ${1:-} == --previous ]]; then
  export ASSIGNMENT=0
  shift
fi
cp -R "$here/../"round-{152,153,154,155} "$tmp/"
trial="$tmp/round-155"
if [[ $ASSIGNMENT == 1 ]]; then
  cat "$here/assignment.patch" >> "$trial/handover.patch"
fi
for name in replay sample; do
  cat "$here/$name.patch" >> "$trial/$name.patch"
done
sed -i 's/handover-$HANDOVER/assignment-$ASSIGNMENT/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
