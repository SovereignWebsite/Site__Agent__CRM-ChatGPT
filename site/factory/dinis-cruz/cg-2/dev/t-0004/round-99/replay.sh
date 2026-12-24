#!/usr/bin/env bash
# Start next to dev/crm from Tool c82afc7 in a new disposable directory.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
mkdir round99
cp -R dev round99/
cd round99
mkdir -p dev/crm/team/keys
cp "$here/../round-69/retry-fixture.cjs" "$here/../round-78/copies.mjs" "$here/counts.mjs" .
(cd dev && node crm/vault-app/build.mjs vov vov)
node counts.mjs dev/vov baseline >baseline.jsonl
if [[ $# -gt 0 ]]; then
  node counts.mjs "$1" round98 >round98.jsonl
fi
