#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=round111/combined/round110-base
if [[ ! -d $base ]]; then bash "$here/../round-111/build.sh"; fi
[[ $(git hash-object "$base/dev/crm/model/crm.mjs") == 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d ]]
[[ $(git hash-object "$base/dev/crm/vault-app/app.html") == 97656dea8c28e3f2973c787d22fbecfc5992b9f5 ]]
mkdir round113
cp -R "$base"/{dev,trial,copies.mjs,retry-fixture.cjs,title-preview.mjs,old.mjs,spacing-note.mjs,*.test.mjs,practice.mjs,reopen.js} round113/
cp "$here"/{download,check-download}.mjs round113/
cd round113
cp reopen.js prior.js
patch --batch --fuzz=0 --forward -p1 <"$here/download.patch"
node --test *.test.mjs
node practice.mjs
node practice.mjs board
node download.mjs
