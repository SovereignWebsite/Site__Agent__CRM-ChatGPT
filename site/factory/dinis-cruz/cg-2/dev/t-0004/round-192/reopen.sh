#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?Tool dev checkout}" && pwd)
copy=$(cd "${2:?Round 191 practice or trial build}/round-191" && pwd)
tmp=$(mktemp -d "$PWD/reopen.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
# Pin the upstream host mock before reusing it. Never edit the checkout.
(cd "$tool" && sha256sum -c - <<'SUMS'
51bb8d763c11c648f050dadadffa353af8c04ca0494b7512273ee781c8138d8b  crm/tests/browser-vault-app-vov.cjs
c5fc9921c9a29ec73d504876923b59287b2b463ac49c27b9921b63c6f23a501d  crm/vault-app/build.mjs
635978d86e39eb7a450cae192a74fccdf7152611e44794d7ae27c97edd0e4106  crm/vault-app/app.html
SUMS
)
test "$(git hash-object "$tool/crm/model/crm.mjs")" = 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
cmp "$tool/crm/model/crm.mjs" "$copy/crm.mjs"
node "$tool/crm/vault-app/build.mjs" vov "$tmp/vov"
sed -n '/^function host(/,/^}$/p' "$tool/crm/tests/browser-vault-app-vov.cjs" >"$tmp/host.cjs"
echo 'module.exports=host' >>"$tmp/host.cjs"
node "$here/reopen.cjs" "$tmp" "$copy"
