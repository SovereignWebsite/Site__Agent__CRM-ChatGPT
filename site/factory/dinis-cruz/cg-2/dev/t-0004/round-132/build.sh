#!/usr/bin/env bash
# Run beside a completed round131/ directory on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round131
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" 5750eb9ba09366371cf93f49f1bf97c35b2d4fe0
verify "$base/dev/phone.mjs" 18d551b1f2cdb878debc389434614a100d86201d
verify "$base/dev/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" 2096a2bf30825226cf420746c98cb1bdb068d318
fi
mkdir round132
cd round132
variant() (
  src=$base/$1
  label=$2
  shift 2
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  mkdir "$label"
  cd "$label"
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev"/{phone.mjs,exercise.mjs} .
  (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/resize.patch")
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
