#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply a round 188 scratch build}"
case "$(sha256sum round-188/index.html | cut -d' ' -f1)" in
  4558e27d2164658f494df575fa079f28a3d430f1e0b6b4d965faa5da5d6be080|28b102e976176588cb6fe1daa025d1eb850267c30ee5e376ba53c8f3555640eb) ;;
  *) echo 'Expected an unchanged round 188 page' >&2; exit 1 ;;
esac
mkdir round-189
cp round-188/{index.html,*.mjs} round-189/
patch --batch --fuzz=0 -d round-189 -p1 <"$here/arrival.patch"
(cd round-189 && node retry.mjs && node listing.mjs && node layout.mjs)
