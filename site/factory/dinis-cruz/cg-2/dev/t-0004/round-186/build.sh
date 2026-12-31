#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 185 scratch build}"
case "$(sha256sum round-185/index.html | cut -d' ' -f1)" in
  463f25bce7821bc3777894e9001f80b3787e9ed9340109511696808e3e5aa587|ef441f2e4bf7c2b287a5aeac795f6a5531a905d59d936ecc6402421565f27283) ;;
  *) echo 'Expected an unchanged round 185 page' >&2; exit 1 ;;
esac
mkdir round-186
cp round-185/{index.html,*.mjs} round-186/
patch --batch --fuzz=0 -d round-186 -p1 <"$here/context.patch"
(cd round-186 && node retry.mjs)
