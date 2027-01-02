#!/usr/bin/env bash
# Substitute only the pinned model in the round 163 test chain.
set -euo pipefail
src=$(cd "$(dirname "$0")/.." && pwd)
tool=$(cd "${1:?Tool checkout}" && pwd)
work=$(mktemp -d "$PWD/proposals.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
cp -R "$src"/round-{69,78,101,102,103,106,108,109,113,124,152,156,157,158,162,163} "$work/"
old=332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
new=c60f2c97b94a9200894a3fda21d3e7b142473ee1
test "$(git hash-object "$tool/crm/model/crm.mjs")" = "$new"
before=762fbb075b168045db7c417bec2f1328350f1f44e476f4cb729ab8fa8867db48
echo "$before  $work/round-158/proposals.sh" | sha256sum -c -
echo "09fbbc2a060a1073d4cd098fb1b73434c69d3fb8758467f3a284aa8e60740e81  $work/round-163/proposals.sh" | sha256sum -c -
for f in "$work"/round-{152/stale.mjs,156/queues.mjs,157/tagged.mjs,158/proposals.sh}; do
  grep -q "$old" "$f"
  sed -i "s/$old/$new/g" "$f"
done
after=$(sha256sum "$work/round-158/proposals.sh" | cut -d' ' -f1)
sed -i "s/$before/$after/g" "$work/round-163/proposals.sh"
bash "$work/round-163/proposals.sh" "$tool" "${2:-}"
