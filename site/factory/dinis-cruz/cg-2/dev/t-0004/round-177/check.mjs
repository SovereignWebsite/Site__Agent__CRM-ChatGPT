// Run against a built practice page or the real pilot assembly.
import assert from 'node:assert/strict'
import {describe} from './result.mjs'

export function checkCounts(clean) {
  const entry=clean.candidate.history.at(-1)
  const snapshot=task=>({
    datasetId:clean.expected.datasetId,path:clean.expected.path,
    recordRevision:'independent',recordText:JSON.stringify(task,null,2)+'\n'
  })
  let cases=0
  for(const edit of [
    h=>h.operation='other-id',
    h=>h.proposal.operation='other-id',
    h=>delete h.operation,
    h=>delete h.proposal.operation,
    h=>delete h.proposal,
    h=>h.operation=' ',
    h=>h.operation=42,
    ()=>{} // same ID on two otherwise identical entries
  ]) for(const first of [false,true]) for(const changed of [false,true]){
    const mixed=structuredClone(clean)
    const other=structuredClone(entry)
    edit(other)
    mixed.candidate.history.splice(first?-1:mixed.candidate.history.length,0,other)
    const task=structuredClone(mixed.candidate)
    if(changed) task.x_evidence.revision='r3'
    const read=snapshot(task)
    const before=structuredClone({clean,mixed,read})
    for(let pass=0;pass<2;pass++){
      const result=describe(mixed,read)
      assert.ok(!Object.hasOwn(result,'entries'))
      if(!first && (typeof other.operation!=='string' || !other.operation.trim())){
        assert.deepEqual(result,{state:'Unverified'})
      }else{
        assert.equal(result.state,'Review history')
        assert.equal(result.ambiguousOperation,true)
        assert.equal(result.evidenceChanged,changed)
      }
      const trusted=describe(clean,read)
      assert.equal(trusted.state,'Review history')
      assert.equal(trusted.entries,2)
      assert.equal(trusted.evidenceChanged,changed)
      assert.deepEqual(describe(mixed,{...read,path:'wrong'}),{state:'Unverified'})
      assert.deepEqual(describe(mixed,{...read,recordText:'{'}),{state:'Unverified'})
    }
    assert.deepEqual({clean,mixed,read},before)
    cases++
  }
  const exact=describe(clean,snapshot(clean.candidate))
  assert.equal(exact.state,'Recorded in this copy')
  assert.equal(exact.entries,1)
  console.log('PASS',clean.expected.path,cases,'mixed versus clean pairs twice, exact receipt intact')
}
