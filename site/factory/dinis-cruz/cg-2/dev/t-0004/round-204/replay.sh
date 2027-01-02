#!/usr/bin/env bash
# Current Tool on a separate copy of the two-task rehearsal.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
tool=$(cd "${1:?Current Tool checkout}" && pwd)
build=$(cd "${2:?Scratch practice or trial build}" && pwd)
out="$build/round-204"
mkdir "$out"
(cd "$tool" && sha256sum -c - <<'SUMS'
9459363c566f31092728910231296e4a968186c6339dc90bb1baaad3dd2816a6  crm/model/crm.mjs
c8e81b9b4a818cfbce4c11905b23dcca67dfa185ced237fece2a3a1bf832975f  crm/vault-app/app.html
c5fc9921c9a29ec73d504876923b59287b2b463ac49c27b9921b63c6f23a501d  crm/vault-app/build.mjs
51bb8d763c11c648f050dadadffa353af8c04ca0494b7512273ee781c8138d8b  crm/tests/browser-vault-app-vov.cjs
fe618dff313d2f90b2b823430be2c22061a847af028fad6a4cfab2fdc82eab7f  crm/llm/agent.mjs
fc97d1bd58eaf783d43125ed2e0a7e8ab5ce89134f2318625af3fbc7ea23a6b9  crm/llm/llm.mjs
b775ab4c9a2d2835113ada488b9ddd3a0beba737b0474baec46a3f54727e2814  crm/llm/panel.mjs
7a97502539a942346cc01d585e16c127d8c37973e79bf9c7115445d92a24220a  crm/llm/tools.mjs
SUMS
)
(cd "$src" && sha256sum -c - <<'SUMS'
83b521ff74fa0feb29ac82c7f3570c9efd0ee0664a07e63be039647f681a9467  round-192/reopen.cjs
fa6ad68992fdb882eeb9cee1c72b1929f90147d6facd952783eaeb3db9702f7b  round-193/named.patch
94662d183e9bef26c307f76aa4cee5e91ac175bf4fa29883df1c8af3bdb6527f  round-193/manifest.cjs
f8d53c9533d98dc03232d2d6f6291d03c6a171430bdc093a4da652b155b26df4  round-203/build.sh
SUMS
)
# Compare the loader with the one used to assemble both earlier builds.
sed -n '/^const norm =/p; /^const isDir =/p; /^async function listAll()/,/^const isMail =/{ /^const isMail =/!p; }' "$tool/crm/vault-app/app.html" >"$out/loader.inc"
cmp "$build/round-185/loader.inc" "$out/loader.inc"
echo "337ddab9e20b28896d8ab1e5dc111d0fb683df5fd7482e2c808c439f2ad3f8ba  $out/loader.inc" | sha256sum -c -
cp -R "$build"/round-{186,187,191} "$out/"
cp "$tool/crm/model/crm.mjs" "$out/round-191/"
bash "$src/round-203/build.sh" "$out"
cmp "$tool/crm/model/crm.mjs" "$out/round-203/crm.mjs"
# Reuse the actual ViV build and host mock without copying a signing roster.
mkdir -p "$out/crm/team/keys" "$out/crm/site/demo"
cp -R "$tool/crm"/{llm,model,vault-app} "$out/crm/"
cp "$tool/crm/site/demo/twin.json" "$out/crm/site/demo/"
node "$out/crm/vault-app/build.mjs" vov "$out/vov"
sed -n '/^function host(/,/^}$/p' "$tool/crm/tests/browser-vault-app-vov.cjs" >"$out/host.cjs"
echo 'module.exports=host' >>"$out/host.cjs"
cp "$src/round-192/reopen.cjs" "$src/round-193/manifest.cjs" "$out/"
patch --batch --fuzz=0 -d "$out" -p1 <"$src/round-193/named.patch"
sed -i 's/saved.reviewedManifest)/saved.reviewedManifest,saved.reviewedOthers)/' "$out/reopen.cjs"
grep -q 'saved.reviewedOthers' "$out/reopen.cjs"
node "$out/reopen.cjs" "$out" "$out/round-203"
