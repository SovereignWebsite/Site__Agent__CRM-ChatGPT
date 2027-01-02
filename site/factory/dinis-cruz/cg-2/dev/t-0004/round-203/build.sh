#!/usr/bin/env bash
# Accept a disposable practice or trial build from round 191.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Path to scratch practice or trial}"
mkdir round-203
cp round-191/{*.mjs,index.html} round-203/
cd round-203
sha256sum -c - <<'SUMS'
a528cfbae3c8cbac52b97562b7dd4df28d3df0cf6e7b09ee7c328f2f4143b85e  review-copy.mjs
c9cface2a4f7bf99eefdb52de33f12232850fcba3296c6d6d354c4872528a806  verify-read.mjs
SUMS
case $(sha256sum index.html | cut -d' ' -f1) in
  0dcc67c7558bf528cbaa2009b458df897d1f425fc8bc22e657a4d0dcfb91d80e|c9cb5bd9b8bd87b9447a7b4072e50139ce6cffd0781e0d67c445b0774388c986) ;;
  *) echo 'Unexpected receipt page'; exit 1;;
esac
patch --batch --fuzz=0 -p1 < "$here/neighbour.patch"
# Pass the new snapshot to local tests. Preserve calls into earlier controls.
sed -i -E '/previous\(/!s/saved.reviewedPaths,saved.reviewedManifest\)/saved.reviewedPaths,saved.reviewedManifest,saved.reviewedOthers)/g
/(verifyRead|verify)\(/s/saved.reviewedPaths\)/saved.reviewedPaths,undefined,saved.reviewedOthers)/g' retry.mjs listing.mjs layout.mjs
cp "$here/neighbour.mjs" .
node neighbour.mjs
for test in retry listing layout; do node "$test.mjs"; done
node "$here/offline.cjs"
node "$here/browser.cjs"
