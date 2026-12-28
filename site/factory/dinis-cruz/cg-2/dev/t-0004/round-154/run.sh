#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/review.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-152" && sha256sum -c <<'HASH'
6c76fff31aa3e86ffdae974f5fb7dbe3bde5b9877e7110ddb4aa2f5fb8c2aa12  check.mjs
74ccf416b1fc1d2229fd3d9ba64a215f4e8a8a9987369828478a712038e794dd  evidence.mjs
d3a1a41ea898c3e4ea79f38f703afc4dcf2a2332516dda71592dce87948370ce  run.sh
HASH
)
(cd "$here/../round-153" && echo '3d77fc8578cd29b99f47bbaab90c6febfb1b8d38f0f1ad5a1366f3e5742ec7e8  evidence.patch' | sha256sum -c -)
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
export PROPOSALS='' REFINED=1
if [[ ${1:-} == --previous ]]; then
  export REFINED=0
  shift
fi
if [[ ${1:-} == --proposals ]]; then
  export PROPOSALS="$PWD/round142/dev"
  verify "$PROPOSALS/title-preview.mjs" 7cc735d4838aa416586c75c2ca12a593b6cf86ee
  verify "$PROPOSALS/check-download.mjs" 1911adc89a6256fe0e44c88ebeeb88dc67a36003
  shift
fi
driver=replay.mjs
if [[ ${1:-} == --sample ]]; then
  driver=sample.mjs
  export SAMPLE="$PWD/reference-refresh-$REFINED.html"
  shift
fi
src=${2:?Tool PR 23 checkout required}/crm/vault-app/app.html
verify "$src" 4a06276d4f5f9eb6cee8195e3fe1689da7eff147
mkdir -p "$tmp/crm/vault-app"
cp "$src" "$tmp/crm/vault-app/app.html"
cp "$here/../round-152/evidence.mjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-153/evidence.patch"
if [[ $REFINED == 1 ]]; then
  patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/comparison.patch"
fi
# Reuse the main model, fixture, host and ViV build. Select the pinned template on a copy.
sed -e '/^async function check(/,$d' -e "s/owner:'Dev'/owner:'Design'/" "$here/../round-152/check.mjs" >"$tmp/check.mjs"
cat "$here/$driver" >>"$tmp/check.mjs"
sed 's|cp "$src/vault-app/app.html"|cp "$here/crm/vault-app/app.html"|' "$here/../round-152/run.sh" >"$tmp/run.sh"
bash "$tmp/run.sh" "$1"
