#!/usr/bin/env bash
# Build a disposable module from the verified round 144 runner.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
prior=$here/../round-144
scratch=$(mktemp -d "$PWD/visits.XXXXXXXX")
trap 'rm -rf "$scratch"' EXIT
(cd "$prior" && sha256sum -c <<'DIGEST'
ee5e5d4372ad655190ca2dd962d0214ca4ec9fc4ef2d786462b69da0a4b77b7e  test.mjs
adbc96e269e216ca64840b2ac08be09ffc129297835689cd95b363ef09718344  focus.mjs
DIGEST
)
cp "$prior/focus.mjs" "$here/"*.mjs "$scratch/"
sed '/^const browser=/,$d' "$prior/test.mjs" > "$scratch/fixture.mjs"
echo 'export {inputs,verified,chromium,hostSource,childSource}' >> "$scratch/fixture.mjs"
if [[ ${1:-} == --regression ]]; then
  shift
  sed -e 's/hostSource(mode)/setupHost(mode)/g' -e 's/modal?childSource:install/modal?setupChild():install/' -n -e '/^const browser=/,$p' "$prior/test.mjs" > "$scratch/body"
  echo "import {inputs,verified,chromium,install} from './fixture.mjs';import assert from 'node:assert/strict';import {setupHost,setupChild} from './setup.mjs'" > "$scratch/regression.mjs"
  echo 'export {install}' >> "$scratch/fixture.mjs"
  cat "$scratch/body" >> "$scratch/regression.mjs"
  node "$scratch/regression.mjs" "$@"
else
  node "$scratch/test.mjs" "$@"
fi
