#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?New scratch directory required}
bash "$here/../round-171/build.sh" "$out"
cd "$out/round-168"
echo 'c98de4f78d8969e24d75987c46909e93f717e02660f9b4ef255560ceef5290b1  index.html' | sha256sum -c -
cp index.html earlier.html
patch --batch --fuzz=0 index.html <"$here/reflow.patch"
