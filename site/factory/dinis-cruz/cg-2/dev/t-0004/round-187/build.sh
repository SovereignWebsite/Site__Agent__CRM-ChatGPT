#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 186 scratch build}"
case "$(sha256sum round-186/index.html | cut -d' ' -f1)" in
  ebe5a5eab42fb97f0f1524f08e03fade8e54d3bf3e1960a508d3f3d5f991d50e|64c930fa8106c556675d0e6995b1c6b0ef6c93198ef401098feb944734dd4581) ;;
  *) echo 'Expected an unchanged round 186 page' >&2; exit 1 ;;
esac
sha256sum -c - <<'SUMS'
174a50b1067d5f9095ab55b2113d6353f5c56e2cb9eead81659cd7b1210d10f7  round-186/review-copy.mjs
9f4eec726201f554b36a53ac596ec1e3ff3c83c991077d61793839cc25e9844a  round-186/verify-read.mjs
1045c961bdfb563abdc5bc24dee7bcab7a9f7beb3c39579d636c1bb5fcfd9f8c  round-186/retry.mjs
SUMS
mkdir round-187
cp round-186/{index.html,*.mjs} round-187/
patch --batch --fuzz=0 -d round-187 -p1 <"$here/listing.patch"
cp "$here/listing.mjs" round-187/
(cd round-187 && node retry.mjs && node listing.mjs)
