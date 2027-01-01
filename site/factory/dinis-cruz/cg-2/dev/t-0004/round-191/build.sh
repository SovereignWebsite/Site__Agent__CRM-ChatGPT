#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 190 scratch build}"
case "$(sha256sum round-190/index.html | cut -d' ' -f1)" in
  720bbd4c24340638ca3bac4e272bfe27f3da4797c18ba9df9d8b7265ca0618d4|4ac318975e6698d67fe93c055a1bb02d3516ce193134ed491b52b48a5cb04654) ;;
  *) echo 'Expected an unchanged round 190 page' >&2; exit 1 ;;
esac
mkdir round-191
cp round-190/{index.html,*.mjs} round-191/
patch --batch --fuzz=0 -d round-191 -p1 <"$here/outline.patch"
(cd round-191 && node retry.mjs && node listing.mjs && node layout.mjs)
