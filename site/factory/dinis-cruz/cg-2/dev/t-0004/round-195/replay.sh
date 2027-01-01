#!/usr/bin/env bash
# Tool dev, round 191 build, PR 19 header diff, PR 21 vault runtime diff
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
tool=$(cd "${1:?Tool checkout}" && pwd)
copy=$(cd "${2:?practice or trial}/round-191" && pwd)
tmp=$(mktemp -d "$PWD/question.XXXXXXXX")
trap 'rm -rf "$tmp"' EXIT
(cd "$tool" && sha256sum -c - <<'SUMS'
51bb8d763c11c648f050dadadffa353af8c04ca0494b7512273ee781c8138d8b  crm/tests/browser-vault-app-vov.cjs
c5fc9921c9a29ec73d504876923b59287b2b463ac49c27b9921b63c6f23a501d  crm/vault-app/build.mjs
635978d86e39eb7a450cae192a74fccdf7152611e44794d7ae27c97edd0e4106  crm/vault-app/app.html
b775ab4c9a2d2835113ada488b9ddd3a0beba737b0474baec46a3f54727e2814  crm/llm/panel.mjs
fc97d1bd58eaf783d43125ed2e0a7e8ab5ce89134f2318625af3fbc7ea23a6b9  crm/llm/llm.mjs
SUMS
)
cmp "$tool/crm/model/crm.mjs" "$copy/crm.mjs"
test "$(git hash-object "$copy/crm.mjs")" = 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
sed -n '/^function host(/,/^}$/p' "$tool/crm/tests/browser-vault-app-vov.cjs" >"$tmp/host.cjs"
echo 'module.exports=host' >>"$tmp/host.cjs"
for mode in dev header drawer combined fixed; do
  dir="$tmp/$mode"
  mkdir "$dir"
  cp -R "$tool/crm" "$dir/"
  html=crm/vault-app/app.html
  if [[ $mode == drawer || $mode == combined || $mode == fixed ]]; then
    patch --batch --fuzz=0 -p1 -d "$dir" <"${4:?PR 21 diff}"
    (cd "$dir" && sha256sum -c - <<'SUMS'
8d8610155649f01bb33920b9227e2e437e9bd20ae7f4ac0feb45307d73baad0d  crm/llm/panel.mjs
003cce3431360debbab75e7237f8191beb0a6aff3b4af8705a8c704c636a6dcb  crm/llm/llm.mjs
32cbd2eff13dd3bc853f0038f664576ae033a23712beb9e513480aaa4bbbe107  crm/vault-app/app.html
SUMS
)
  fi
  if [[ $mode == header || $mode == combined || $mode == fixed ]]; then
    # PR 21 changes a neighbouring CSS line. Require exact resulting bytes in either case.
    patch --batch --fuzz=2 "$dir/$html" <"${3:?PR 19 diff}"
    digest=e0e0ab614d393a7d2de30a37781e97005cb09a454316fab52f9c01588c0e550b
    if [[ $mode == header ]]; then digest=82369470897e11457b6268ee54cccaf3b9ed663f3787f4487edf89d0ebd6a76d; fi
    (cd "$dir" && echo "$digest  $html" | sha256sum -c -)
  fi
  if [[ $mode == fixed ]]; then
    file="$dir/crm/llm/panel.mjs"
    sed -i "/if (doc.activeElement === q .*q.scrollIntoView/r $here/reveal.js" "$file"
    grep -q 'focus ring inside' "$file"
  fi
  node "$dir/crm/vault-app/build.mjs" vov "$dir/vov"
done
node "$here/question.cjs" "$tmp" "$copy"
