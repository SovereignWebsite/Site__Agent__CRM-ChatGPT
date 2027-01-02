#!/usr/bin/env bash
# Use an earlier trial as read-only input. Never modify its original checks.
set -euo pipefail
src=$(cd "$(dirname "$0")/.." && pwd)
tool=$(cd "${1:?PR 26 dd7c167}" && pwd)
trial=$(cd "${2:?Round 191 trial}" && pwd)
fixture=$(realpath "${3:?Team round 8 data.json}")
work=$(mktemp -d "$PWD/portable.XXXXXXXX")
echo "Replay in $work"
echo "bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f  $fixture" | sha256sum -c -
echo "58e4a71069f157ab66cd5a5158d88a6aef6c3cc71a7681582fcbcf78a576a3ed  $tool/crm/model/crm.mjs" | sha256sum -c -
cp -R "$trial"/round-{185,186,187,191} "$work/"
mkdir "$work/src"
cp -R "$src"/round-{69,78,101,102,103,106,108,109,113,124,152,156,157,158,162,163,192,193,203,204} "$work/src/"
cd "$work/src/round-204"
sed -i 's/c60f2c97b94a9200894a3fda21d3e7b142473ee1/48c651232f68d8950641f4bea23930108b61a6ba/' proposals.sh
sed -i 's/9459363c566f31092728910231296e4a968186c6339dc90bb1baaad3dd2816a6/58e4a71069f157ab66cd5a5158d88a6aef6c3cc71a7681582fcbcf78a576a3ed/' replay.sh
# The old negative control expected lost evidence and an invented creation time.
echo "3a00bdbdce11d7b3026de429044edb97628a7cc059fd9911e97605c860235df4  ../round-78/title.test.mjs" | sha256sum -c -
sed -i '15,16c\    assert.deepEqual(baseline.record,{...t,title:req.title,updated_at:req.at,history:baseline.record.history})\n    assert.deepEqual(JSON.parse(baseline.text),baseline.record)' ../round-78/title.test.mjs
bash proposals.sh "$tool" "$fixture"
bash replay.sh "$tool" "$work"
bash access.sh "$work"
