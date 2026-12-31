#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?Supply a round 184 scratch build and Tool dev checkout}
viewer=${2:?Supply Tool dev checkout}/crm/vault-app/app.html
case "$(sha256sum "$out/round-184/index.html" | cut -d' ' -f1)" in
  dd4dfde991c625173f813d2e3457b644c6620753df1a97bb46262985a5d50630|7117ab0e241230b7524c82f7119ebf76595519c5b3c2939188bb01d2308cb271) ;;
  *) echo 'Expected an unchanged round 184 page' >&2; exit 1 ;;
esac
dest="$out/round-185"
mkdir "$dest"
cp "$out"/round-184/{index.html,*.mjs} "$dest/"
extract(){
  sed -n '/^const norm =/p; /^const isDir =/p; /^async function listAll()/,/^const isMail =/{ /^const isMail =/!p; }' "$1"
}
extract "$viewer" >"$dest/loader.inc"
if [[ -n ${3:-} ]]; then
  extract "$3/index.html" >"$dest/team.inc"
  cmp "$dest/loader.inc" "$dest/team.inc"
fi
(cd "$dest" && echo '337ddab9e20b28896d8ab1e5dc111d0fb683df5fd7482e2c808c439f2ad3f8ba  loader.inc' | sha256sum -c -)
{
  echo 'export function reader(vfs){ const sg={vfs}'
  cat "$dest/loader.inc"
  echo 'return {listAll,readSome} }'
} >"$dest/reader.mjs"
# Use the same taskCoverage module in the fixed examples and the adapter run.
if [[ ! -f "$dest/title-preview.mjs" ]]; then
  cp "$here/../round-101/title-preview.mjs" "$dest/"
  for file in 102/source 106/review 108/validation; do
    sed '/^--- a\/reopen.js/,$d' "$here/../round-$file.patch" | patch -d "$dest" -p1 --batch --fuzz=0
  done
fi
(cd "$dest" && echo 'fa3f189210b1b0fc3f37e3dea80cabc48d4e6fff88e7b3ba503244e96dbc9a12  title-preview.mjs' | sha256sum -c -)
cp "$here"/{verify-read.mjs,retry.mjs} "$dest/"
patch --batch --fuzz=0 -d "$dest" -p1 <"$here/retry.patch"
(cd "$dest" && node retry.mjs)
