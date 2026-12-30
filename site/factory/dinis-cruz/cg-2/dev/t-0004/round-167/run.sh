#!/usr/bin/env bash
set -euo pipefail
export trial=$(cd "$(dirname "$0")" && pwd)
export prior="$trial/../round-166"
(cd "$prior" && sha256sum -c <<'HASH'
b7de14209b0b368b972b33acac9d8ec7b663131998b34b041b846930781443c9  run.sh
b35db146c791ca36222c0afd50fb20db4c59699a9dfd9e11a0f00aa8766776bd  check.mjs
84fbf6bd8dbd49210223ff4fb4e4a15431ed4d1c290666c6320161537cd867ed  plan.mjs
HASH
)
# Reuse the pinned assembly up to its final Node invocation.
{
  sed -e 's/^here=.*/here="$prior"/' -e '$d' "$prior/run.sh"
  cat <<'RUN'
cp "$trial/readback.mjs" .
cp "$trial/check.mjs" receipt.mjs
sed -i '/assert.equal(accepted.state/a\  await check(accepted,adapter)' check.mjs
sed -i '/assert.equal(accepted.state/a\  writeFileSync(root+".prepared",JSON.stringify(accepted),{flag:"wx"})' check.mjs
sed -i '/process.exit(0)/i\  checkDisk(JSON.parse(readFileSync(root+".prepared","utf8")), files[path])' check.mjs
cat >>check.mjs <<'IMPORTS'

import {check} from './receipt.mjs'
import {readback} from './readback.mjs'
function checkDisk(prepared,recordText){
  const snapshot={datasetId:'alpha001',path:copy(process.argv[3]).path,
    recordRevision:'committed',recordText}
  assert.equal(readback(prepared,snapshot),'Recorded in this copy')
  const row=JSON.parse(recordText)
  row.history.push(structuredClone(row.history.at(-1)))
  assert.equal(readback(prepared,{...snapshot,recordText:encode(row)}),'Review history')
  console.log('Cold read',snapshot.path,'exact and duplicate checked')
}
import * as adapter from './adapter.mjs'
IMPORTS
node check.mjs "$fixture"
RUN
} | bash -s -- "$@"
