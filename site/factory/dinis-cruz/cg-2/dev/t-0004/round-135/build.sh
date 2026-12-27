#!/usr/bin/env bash
# Run beside a completed round134/ directory on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round134
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" dc71e26a93de253ed6f845bb421d90671e9e9c7a
verify "$base/dev/phone.mjs" 18d551b1f2cdb878debc389434614a100d86201d
verify "$base/dev/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" 7563b62e9cbf63aa5df6b0b9f3f59c71bfb92e7b
fi
mkdir round135
cd round135
variant() (
  src=$base/$1
  label=$2
  shift 2
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  mkdir "$label"
  cd "$label"
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev"/{phone.mjs,exercise.mjs} .
  (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/keyboard.patch")
  node tool/crm/vault-app/build.mjs vov main 2>build.log || { cat build.log; exit 1; }
  node phone.mjs --edge "$@"
  node exercise.mjs
)
for copy in dev focus; do
  if [[ -d "$base/$copy" ]]; then
    variant "$copy" "$copy"
    variant "$copy" "$copy-fallback" --fallback
  fi
done
