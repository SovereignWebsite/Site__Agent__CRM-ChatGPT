#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/display.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-146" && sha256sum -c <<'HASH'
9ba1b13c952b208229d8ae0b9325860a9a9808261e345854adc2b5d077c6dabb  check.mjs
f5d56265ccbca4b230f2722e0a18357fe4b8c61577d8eb6f399a023e01af43c7  run.sh
b1694d43b9003b5002a8abdb8735e2e2809a4b1e4c4bcc7cbd71d789b1d4c3c4  visit.patch
HASH
)
ln -s "$here/../round-144" "$tmp/round-144"
ln -s "$here/../round-145" "$tmp/round-145"
cp -R "$here/../round-146" "$tmp/trial"
if [[ ${1:-} == --baseline ]]; then
  shift
else
  cat "$here/display.patch" >> "$tmp/trial/visit.patch"
fi
if [[ ${1:-} == --capture ]]; then
  shift
  cp "$here/capture.mjs" "$tmp/trial/check.mjs"
fi
bash "$tmp/trial/run.sh" "$@"
