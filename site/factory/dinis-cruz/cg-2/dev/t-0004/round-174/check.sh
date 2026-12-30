#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d "$PWD/keyboard.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$here/../round-165" && sha256sum -c <<'HASH'
23ff5013e98bdf4419d54e3df440f28f59182cda86490fbf58966bb42e6bebf4  turn.inc
33d77f2f098600f839cb1a7094e8f3ced20cfd037a5fd1e1d55796408953fe4a  check.sh
HASH
)
mkdir "$tmp/round-160" "$tmp/round-165"
cp "$here/../round-160/check.mjs" "$tmp/round-160/"
cp "$here/../round-165/check.sh" "$tmp/round-165/"
# Programmatic scrollBy is synchronous. Preserve the existing three-frame
# settle and all assertions. Only keyboard input needs a movement barrier.
sed -e '/Let keyboard scrolling/r '"$here"'/scroll.inc' \
    -e '/Let keyboard scrolling/d' -e '/await page.waitForTimeout(300)/d' \
    "$here/../round-165/turn.inc" >"$tmp/round-165/turn.inc"
bash "$tmp/round-165/check.sh"
