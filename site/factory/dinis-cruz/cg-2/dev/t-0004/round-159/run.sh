#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/resize.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-158" && sha256sum -c <<'HASH'
dcaeae2d401135471b83173fed1e7736c4f7a50ec4e5d1216cbfd72e1cb13786  align.mjs
56725a7919665f42e5c889e1f737708c3703999df3932fd49f26d48fd40a7dd1  sample.patch
51450c1c93886ffeef84a1d923575fab2c14a6874a35b3affb5a0675bdfd83fd  run.sh
HASH
)
cp -R "$here/../"round-{152,153,154,155,156,157,158} "$tmp/"
trial="$tmp/round-158"
cp "$here/resize.mjs" "$trial/"
mv "$trial/align.mjs" "$trial/previous.mjs"
cat >"$trial/align.mjs" <<'JS'
import {align as previous} from './previous.mjs'
import {install} from './resize.mjs'
export const align = html => install(previous(html))
JS
sed -i 's/\$TITLE_MODE-title-\$ALIGN/\$TITLE_MODE-resize-\$ALIGN/' "$trial/run.sh"
bash "$trial/run.sh" "$@"
