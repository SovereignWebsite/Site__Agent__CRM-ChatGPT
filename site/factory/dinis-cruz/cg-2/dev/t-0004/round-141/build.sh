#!/usr/bin/env bash
# Run beside a completed round140/ directory on disposable copies.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round140
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" 850e0db9d0ed55aafbbd283922cdda5f2bcfe24d
verify "$base/dev/phone.mjs" 18d551b1f2cdb878debc389434614a100d86201d
verify "$base/dev/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" 4c43d69084abce79e3cb7be70bd2d28b00bdeb0a
fi
mkdir round141
cd round141
variant() (
  src=$base/$1
  label=$2
  shift 2
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  mkdir "$label"
  cd "$label"
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev"/{phone.mjs,exercise.mjs} .
  verify preview.mjs a53c0ab9c999405dfa528141c05af3799aee98a0
  patch --batch --forward --fuzz=0 preview.mjs <"$here/preview.patch"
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
