#!/usr/bin/env bash
# TOOL_DEV, round 191 build directory, and optionally PR 19's app.html diff
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?Tool checkout}" && pwd)
copy=${2:?practice or trial build}
tmp=$(mktemp -d "$PWD/header.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/.." && sha256sum -c - <<'HASHES'
83b521ff74fa0feb29ac82c7f3570c9efd0ee0664a07e63be039647f681a9467  round-192/reopen.cjs
de7dfaa9d680475f85ca6c73fee1ff3326fdd15f06737a412b02576f6c73e8a9  round-192/reopen.sh
94662d183e9bef26c307f76aa4cee5e91ac175bf4fa29883df1c8af3bdb6527f  round-193/manifest.cjs
fa6ad68992fdb882eeb9cee1c72b1929f90147d6facd952783eaeb3db9702f7b  round-193/named.patch
HASHES
)
cp "$here"/../round-192/reopen.{sh,cjs} "$here/../round-193/manifest.cjs" "$here/header.cjs" "$tmp/"
patch --batch --fuzz=0 -d "$tmp" -p1 <"$here/../round-193/named.patch"
# The pinned helper already runs at each of six identity checkpoints.
sed -i "/^async function expectTitle(page,named){/a\  await require('./header.cjs')(page,named)" "$tmp/manifest.cjs"
grep -q header.cjs "$tmp/manifest.cjs"
export HEADER_CASE=control
if [[ $# == 3 ]]; then
  export HEADER_CASE=candidate
  original=635978d86e39eb7a450cae192a74fccdf7152611e44794d7ae27c97edd0e4106
  candidate=82369470897e11457b6268ee54cccaf3b9ed663f3787f4487edf89d0ebd6a76d
  file=crm/vault-app/app.html
  (cd "$tool" && echo "$original  $file" | sha256sum -c -)
  mkdir "$tmp/tool"
  cp -R "$tool/crm" "$tmp/tool/"
  tool="$tmp/tool"
  patch --batch --fuzz=0 "$tool/$file" <"$3"
  (cd "$tool" && echo "$candidate  $file" | sha256sum -c -)
  sed -i "s/$original/$candidate/" "$tmp/reopen.sh"
elif [[ $# != 2 ]]; then exit 2
fi
echo "$HEADER_CASE $copy"
bash "$tmp/reopen.sh" "$tool" "$copy"
