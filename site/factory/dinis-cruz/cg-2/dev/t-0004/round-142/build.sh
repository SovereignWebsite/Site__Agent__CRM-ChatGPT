#!/usr/bin/env bash
# Run beside a completed round141/ directory on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round141
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" 8a0b0e9dbd27a2f69c6191497a34d708509349e5
verify "$base/dev/phone.mjs" 18d551b1f2cdb878debc389434614a100d86201d
verify "$base/dev/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" a1e9faae935e362e8f1c19af6dd2928d91baa0e1
fi
mkdir round142
cd round142
variant() (
  src=$base/$1
  label=$2
  shift 2
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  mkdir "$label"
  cd "$label"
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev"/{phone.mjs,exercise.mjs} .
  verify preview.mjs b14d344d8786a4d0a272a6dac520c8bac64cfbe7
  (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/focus.patch")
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
