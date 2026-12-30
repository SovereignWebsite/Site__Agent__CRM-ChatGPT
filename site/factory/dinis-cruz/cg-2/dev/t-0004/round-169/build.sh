#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?New scratch directory required}
(cd "$here/../round-168" && echo '02c788a550a978550b6a00b82dbe499fe9b995a2bf23723da54a5df6321666a0  index.html' | sha256sum -c -)
mkdir "$out"
mkdir "$out/round-167"
cp "$here/../round-167/readback.mjs" "$out/round-167/"
cp -r "$here/../round-168" "$out/"
cp "$out/round-168/index.html" "$out/round-168/control.html"
# Inline the two additions so the existing local browser runner can replay unchanged.
cd "$out/round-168"
sed -e '/^section{border-color:/r '"$here"'/short.css' -e '/^<script type="module">/r '"$here"'/turn.mjs' control.html > index.html
