#!/usr/bin/env bash
# UI-only fixture for reviewers without the team adapter. No host access.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
src="$here/.."
out=${2:?Supply Tool dev and new scratch directory}
test ! -e "$out"
bash "$src/round-182/build.sh" "$out"
mkdir "$out/round-183"
cp "$out"/round-168/{operation,practice,readback,result}.mjs "$out/round-183/"
cp "$here"/{index.html,example.mjs,review-copy.mjs} "$out/round-183/"
cp "$1/crm/model/crm.mjs" "$out/round-183/"
cp "$src/round-69/retry-fixture.cjs" "$out/round-183/"
cd "$out/round-183"
echo '2fb80368fb1ef8fda13d834585d096df8e949af62b47a0ca054aaebe241ebea3  retry-fixture.cjs' | sha256sum -c -
test "$(git hash-object crm.mjs)" = 332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d
node -e 'console.log("export default "+JSON.stringify(require("./retry-fixture.cjs")(),null,2))' >fixture.mjs
sed -i 's/Practice with two synthetic tasks./UI practice only. The team adapter is absent./' index.html
cat >plan.mjs <<'JS'
// Only two fixed examples. Never consume a user proposal as authorisation.
import {practice} from './practice.mjs'
import {example} from './example.mjs'
import {same} from './readback.mjs'
export function plan(input){
  const root=input.current.path.split('/')[0]
  const stage=input.proposal.stage
  if(!['crm','board'].includes(root) || !['waiting','done'].includes(stage) ||
      !same(input,example(root,stage))) return {state:'Unknown example'}
  const draft=practice(root)
  const base=JSON.parse(input.origin.recordText)
  const entry=draft.candidate.history[0]
  draft.expected.recordText=input.origin.recordText
  draft.reviewedDecision.stage=entry.stage=entry.proposal.stage=stage
  draft.candidate={...base,...draft.candidate,stage,history:[...base.history,entry]}
  return draft
}
JS
