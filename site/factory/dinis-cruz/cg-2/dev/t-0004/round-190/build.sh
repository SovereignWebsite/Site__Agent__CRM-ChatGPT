#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 189 scratch build}"
case "$(sha256sum round-189/index.html | cut -d' ' -f1)" in
  d3a0d2ffbb844678e4d559525f5c76145564388e60e3bf467bd5b7ea126ff37f|cbc8cdc14d0385bde11962bf84cacc556070faeb75ca61b2f88e3ebdb5690248) ;;
  *) echo 'Expected an unchanged round 189 page' >&2; exit 1 ;;
esac
mkdir round-190
cp round-189/{index.html,*.mjs} round-190/
patch --batch --fuzz=0 -d round-190 -p1 <"$here/rotate.patch"
(cd round-190 && node retry.mjs && node listing.mjs && node layout.mjs)
