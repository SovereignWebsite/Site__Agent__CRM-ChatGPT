#!/usr/bin/env bash
# Apply only to an existing round 183 scratch build. Leave its control intact.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Path to a round 183 practice or adapter build}
cd "$out"
case "$(sha256sum round-183/index.html | cut -d' ' -f1)" in
  55271cc597d92b385eba2571579e97d8a09e05bd5afadec83c4842ef4f252042|1631dbf7558331f68816073ab45fd256db8dcd79d5aa6e653abd9f030dc7e4f4) ;;
  *) echo 'Expected an unchanged round 183 page' >&2; exit 1 ;;
esac
mkdir round-184
cp round-183/{index.html,*.mjs} round-184/
patch --batch --fuzz=0 -d round-184 -p1 <"$here/pending.patch"
