#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?New scratch directory required}
bash "$here/../round-169/build.sh" "$out"
cd "$out/round-168"
echo '1318bee873061ab2ee0c6eb2f1a4444f70b2388aaf9176496abcf1896a3c2ffc  index.html' | sha256sum -c -
mv index.html prior.html
sed -e '/^\/\/ Keep the focused check/,/^})$/d' \
    -e '/^<script type="module">/r '"$here"'/resize.mjs' \
    -e '/^  showResult(/a\  rememberCheck()' \
    -e '/^  button{scroll-margin-block:8px}/,+1{ /^}$/r '"$here"'/compact.css
    }' prior.html > index.html
