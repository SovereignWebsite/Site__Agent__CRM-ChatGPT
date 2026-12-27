#!/usr/bin/env bash
# Run beside a completed round132/ directory on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round132
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" a96a2d396359034f978c9e9a0d803010bb23f191
verify "$base/dev/phone.mjs" 18d551b1f2cdb878debc389434614a100d86201d
verify "$base/dev/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" e18341fca741c03731d9db67c52bd7e97e51567f
fi
mkdir round133
cd round133
variant() (
  src=$base/$1
  label=$2
  shift 2
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  mkdir "$label"
  cd "$label"
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev"/{phone.mjs,exercise.mjs} .
  (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/rotation.patch")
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
