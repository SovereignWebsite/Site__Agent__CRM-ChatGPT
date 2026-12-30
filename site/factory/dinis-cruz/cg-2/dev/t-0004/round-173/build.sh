#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
out=${1:?New scratch directory required}
bash "$here/../round-172/build.sh" "$out"
cd "$out/round-168"
echo 'cd09085be22a5a83160a7b9d07b25ee2cdd699fcf8508bf1e4f1a7416e848014  index.html' | sha256sum -c -
cp index.html fixed-size.html
patch --batch --fuzz=0 index.html <"$here/text.patch"
