#!/usr/bin/env bash
# Run from the parent of the previous disposable replay.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
base=$PWD/round130
verify() { [[ $(git hash-object "$1") == "$2" ]] || { echo "Unexpected input $1" >&2; exit 1; }; }
verify "$base/dev/tool/crm/vault-app/app.html" 921e5a76c9ca86887424991c1ec126000d581472
verify "$base/dev/phone.mjs" 881e12f05193121d23fc9f47135cd0f2207c9d7a
verify "$here/../round-130/exercise.mjs" a8021fc9ab46a9936d2ebc62d0a12397bfd96ba5
if [[ -d "$base/focus" ]]; then
  verify "$base/focus/tool/crm/vault-app/app.html" 18c23fb4f5c023a914988c9ff8ae1d4b1172248f
fi
mkdir round131
cd round131
variant() (
  label=$1
  src=$base/$2
  shift 2
  mkdir "$label"
  cd "$label"
  verify "$src/host.cjs" 7f7ec1892e64622923d142b24b68399f53f804b5
  cp -R "$src"/{tool,dev,*.mjs,host.cjs,retry-fixture.cjs} .
  cp "$base/dev/phone.mjs" "$here/../round-130/exercise.mjs" .
  patch --batch --forward --fuzz=0 -p1 <"$here/phone.patch"
  if [[ $label != control ]]; then
    (cd tool && patch --batch --forward --fuzz=0 -p1 <"$here/visible.patch")
  fi
  node tool/crm/vault-app/build.mjs vov main 2>build.log || { cat build.log; exit 1; }
  node phone.mjs --edge "$@"
  node exercise.mjs
)
variant control dev
for copy in dev focus; do
  if [[ -d "$base/$copy" ]]; then
    variant "$copy" "$copy"
    variant "$copy-fallback" "$copy" --fallback
  fi
done
