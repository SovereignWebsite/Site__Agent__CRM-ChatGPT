#!/usr/bin/env bash
# Start with only the pinned Tool sources under dev/ in a disposable directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
test ! -e round102
bash "$rounds/round-102/replay.sh"
cd round102
cp "$here/host.mjs" .
mkdir trial
cp -R dev/crm trial/
(cd trial && patch --batch --forward --fuzz=0 -p1 <"$here/identity.patch" && node crm/vault-app/build.mjs vov vov)
node host.mjs dev >dev.jsonl
node host.mjs trial >trial.jsonl
wc -l dev.jsonl trial.jsonl
cp "$here/refs.test.mjs" .
node --test refs.test.mjs
