import assert from 'node:assert/strict'
import {describe} from './result.mjs'
import {practice,sample} from './practice.mjs'

export function checkCombined(prepared) {
  const before = structuredClone(prepared)
  const rows = {single:1,first:2,last:2,replace:1,duplicate:2,missing:null}
  for (const [order,entries] of Object.entries(rows)) {
    for (const changed of [false,true]) {
      const read = sample(prepared,order,changed)
      const original = structuredClone(read)
      const state = order !== 'single' ? 'Review history'
        : changed ? 'Review changes' : 'Recorded in this copy'
      const want = {state,entries,evidenceChanged:changed,path:prepared.expected.path,
        owner:prepared.candidate.owner,next:prepared.candidate.next_step}
      assert.deepEqual(describe(prepared,read),want)
      assert.deepEqual(describe(prepared,read),want)
      assert.deepEqual(read,original)
    }
  }
  const read = sample(prepared,'last',true)
  for (const invalid of [null,{...read,path:'elsewhere'},{...read,datasetId:'other'},
      {...read,recordText:'{'},{...read,recordRevision:''},
      {...read,recordText:read.recordText.replace('t-0042','t-0043')}]) {
    assert.deepEqual(describe(prepared,invalid),{state:'Unverified'})
  }
  for (const [edit,want] of [
    [t=>delete t.x_evidence,true],
    [t=>t.x_evidence.source+=' ',true],
    [t=>t.x_evidence=Object.fromEntries(Object.entries(t.x_evidence).reverse()),false]
  ]) {
    const task = JSON.parse(sample(prepared,'first',false).recordText)
    edit(task)
    const r = describe(prepared,{...read,recordText:JSON.stringify(task)})
    assert.equal(r.state,'Review history')
    assert.equal(r.evidenceChanged,want)
  }
  assert.deepEqual(prepared,before)
  console.log('PASS',prepared.expected.path,'12 paired cases twice, 6 withheld, 3 evidence controls')
}
for (const root of ['crm','board']) checkCombined(practice(root))
