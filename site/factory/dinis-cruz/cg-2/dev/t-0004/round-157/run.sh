#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/badge.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-156" && sha256sum -c <<'HASH'
136391e4fd876f2f0ef62aebfea35b1cfc60d25078a6e9279edb574fad322073  assignment.patch
c35ae2d89a20212910fe246e24e931731a389a73e020b9ebd2b6288a28e856fd  replay.patch
dadbc8d6bd4f02fcc5aef0d8201644b07b10f8317ae9cce15d5a8d8a89dff6d3  sample.patch
7c133cecaa223783da2852386b45d5ba9a56716c9f823e1072c84eaa8d32c749  run.sh
HASH
)
export BADGE=1
if [[ ${1:-} == --previous ]]; then
  export BADGE=0
  shift
fi
cp -R "$here/../"round-{152,153,154,155,156} "$tmp/"
trial="$tmp/round-156"
if [[ $BADGE == 1 ]]; then
  cat "$here/badge.patch" >> "$trial/assignment.patch"
fi
for name in replay sample; do
  cat "$here/$name.patch" >> "$trial/$name.patch"
done
sed -i 's/assignment-$ASSIGNMENT/badge-$BADGE/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
