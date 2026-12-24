#!/usr/bin/env bash
# Start in a disposable directory beside Tool dev/crm. Optional absolute round 98 VoV path.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
rounds=$(dirname "$here")
mkdir round100
cp -R dev round100/
cd round100
mkdir -p dev/crm/team/keys
cp "$rounds"/round-69/retry-fixture.cjs "$rounds"/round-78/{copies,title-preview}.mjs .
cp "$rounds"/round-99/counts.mjs "$here"/queue.mjs .
patch --batch --forward --fuzz=0 -p1 <"$here/events.patch"
(cd dev && node crm/vault-app/build.mjs vov vov)
for input in mouse touch; do
  node counts.mjs dev/vov baseline "$input" >"baseline-$input.jsonl"
  if [[ $# -gt 0 ]]; then
    node counts.mjs "$1" round98 "$input" >"round98-$input.jsonl"
  fi
done
