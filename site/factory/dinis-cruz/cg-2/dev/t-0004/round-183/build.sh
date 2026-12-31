#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
out=${3:?Supply Tool dev, team checkout and new scratch directory}
test ! -e "$out"
bash "$src/round-182/build.sh" "$out"
export demo="$(realpath "$out")/round-183"
mkdir "$demo"
cp "$out"/round-168/{operation,plan,readback,result}.mjs "$demo/"
(cd "$demo" && sha256sum -c <<'HASH'
6b97f4869c2011ab4efe9dec5d77d390efce001b619af93e799bcae45222c0dd  plan.mjs
e5cc12f664f90f595c864750e9819d43a5235a529b63665b6d192af085b66d95  result.mjs
fab455503b8f3b233cbb9ac4764fbd0811ad7ce9f8478fd08b0cf3693296ac94  readback.mjs
ecc2b8df668592981be3d669cbf2f823d8c2b26286744214b5ed301e0cdc00a0  operation.mjs
HASH
)
# Reuse the original fixture loader and pinned model and adapter checks.
export assembler="$src/round-166"
(cd "$assembler" && sha256sum -c <<'HASH'
b7de14209b0b368b972b33acac9d8ec7b663131998b34b041b846930781443c9  run.sh
b35db146c791ca36222c0afd50fb20db4c59699a9dfd9e11a0f00aa8766776bd  check.mjs
HASH
)
{
  sed 's/^here=.*/here="$assembler"/' "$assembler/run.sh"
  cat <<'RUN'
cp {adapter,board,crm,review,title-preview}.mjs "$demo/"
node -e 'const f=require("./retry-fixture.cjs");f(process.argv[1]);require("node:fs").writeFileSync(process.env.demo+"/fixture.mjs","export default "+JSON.stringify(f(),null,2)+"\n",{flag:"wx"})' "$fixture"
# Extract the actual earlier in-memory commit for the negative control.
sed -n '/^  function commit(/,/^  }$/p' check.mjs > "$demo/control.mjs"
echo 'export {commit}' >> "$demo/control.mjs"
sed -i '1i const encode=t=>JSON.stringify(t,null,2)+"\\n"' "$demo/control.mjs"
RUN
} | bash -s -- "$1" "$2"
cp "$here"/{index.html,example.mjs,review-copy.mjs,check.mjs} "$demo/"
(cd "$demo" && node check.mjs)
