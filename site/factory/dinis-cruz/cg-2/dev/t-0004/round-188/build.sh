#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 187 scratch build}"
case "$(sha256sum round-187/index.html | cut -d' ' -f1)" in
  b05eb6919387c2254a18e13fa9ce42e5f428a67002168e3ba0a760637c9ac50f|80356e91d55ccec63f2edbad9081a2ebb4092eede7a8ac34e01467f4f33bcf20) ;;
  *) echo 'Expected an unchanged round 187 page' >&2; exit 1 ;;
esac
sha256sum -c - <<'SUMS'
512a5b15260d81423686c0a00a7880044a734372b17ca229c292ab4354162cc5  round-187/review-copy.mjs
42cdb1e45cb532313806608003a4381ae66c1437cb75ea8a6e774d30d20d5086  round-187/verify-read.mjs
1c9f254ea16e7daddeebede37d75af5883926a43ed588459e184ce3a2ae4dcad  round-187/result.mjs
SUMS
mkdir round-188
cp round-187/{index.html,*.mjs} round-188/
patch --batch --fuzz=0 -d round-188 -p1 <"$here/layout.patch"
cp "$here/layout.mjs" round-188/
(cd round-188 && node retry.mjs && node listing.mjs && node layout.mjs)
