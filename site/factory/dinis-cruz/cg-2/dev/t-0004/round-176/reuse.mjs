import {readback as previousReadback} from './previous-readback.mjs'
import {describe} from './result.mjs'
import {check} from './receipt.mjs'
import {checkCombined} from './combined.mjs'
import {readback} from './readback.mjs'
import assert from 'node:assert/strict'
import {plan as previous} from './previous.mjs'
import {plan} from './plan.mjs'

export async function checkReuse(input,accepted) {
  await check(accepted)
  checkCombined(accepted)
  const {path}=input.current
  const base=input.origin.recordText
  const pull=candidate=>({datasetId:input.origin.datasetId,path,
    recordRevision:'v2',recordText:JSON.stringify(candidate,null,2)+'\n'})
  const entry=accepted.candidate.history.at(-1)
  for(const history of [[],[null],[{}],[{operation:' '}]]) {
    const invalid=structuredClone(accepted)
    invalid.candidate.history=history
    assert.deepEqual(describe(invalid,pull(accepted.candidate)),{state:'Unverified'})
  }
  const conflict=structuredClone(entry)
  conflict.proposal.reason+=' changed'
  const nested={...entry,operation:'unrelated'}
  const outer={...entry,proposal:{...entry.proposal,operation:'unrelated'}}
  const missing={...entry}
  delete missing.operation
  const other={...outer,operation:'unrelated'}

  // The collision already exists when the host binds the original record.
  // Changing just the current read would exercise a different stale-base guard.
  function bind(text) {
    const x=structuredClone(input)
    x.origin.recordText=x.current.snapshot.files[path]=text
    return x
  }
  function append(entries) {
    const row=JSON.parse(base)
    row.history.push(...entries)
    return bind(JSON.stringify(row,null,2)+'\n')
  }
  const collisions=[
    ['single',[entry],'already recorded'],
    ['different actor',[{...entry,by:'Someone else'}],'already recorded'],
    ['duplicate',[entry,entry],'already recorded'],
    ['conflict last',[entry,conflict],'already recorded'],
    ['conflict first',[conflict,entry],'operation conflict'],
    ['outer only',[outer],'operation conflict'],
    ['nested only',[nested],'Prepared on copy'],
    ['missing outer',[missing],'Prepared on copy']
  ]
  for(const [name,entries,control] of collisions){
    const x=append(entries)
    const before=structuredClone(x)
    if(control==='operation conflict'){
      await assert.rejects(previous(x),{message:control})
    }else{
      const prior=await previous(x)
      assert.equal(prior.state,control,name)
      if(control==='Prepared on copy'){
        const matches=prior.candidate.history.filter(h=>h.proposal?.operation===entry.operation)
        assert.equal(matches.length,2)
        // Simulate an exact task read, without persisting the ambiguous candidate.
        const snapshot=pull(prior.candidate)
        assert.equal(previousReadback(prior,snapshot),'Recorded in this copy')
        for(const prepared of [prior,accepted]){
          const report=describe(prepared,snapshot)
          assert.equal(report.state,'Review history')
          assert.equal(report.entries,2)
          assert.equal(report.evidenceChanged,false)
          assert.deepEqual(describe(prepared,{...snapshot,recordText:'{'}),{state:'Unverified'})
          assert.deepEqual(describe(prepared,{...snapshot,path:'elsewhere'}),{state:'Unverified'})
          const revised=structuredClone(prior.candidate)
          revised.x_evidence.revision='r3'
          const changed=describe(prepared,pull(revised))
          assert.equal(changed.state,'Review history')
          assert.equal(changed.evidenceChanged,true)
          assert.equal(changed.entries,2)
        }
      }
    }
    for(let n=0;n<2;n++) assert.deepEqual(await plan(x),{state:'Review history'},name)
    assert.deepEqual(x,before)
    console.log(path,name,control,'=> Review history')
  }
  // Scope the check to the target operation, preserving independent history.
  const independent=append([other])
  const result=await plan(independent)
  assert.equal(result.state,'Prepared on copy')
  assert.deepEqual(result.candidate.history.slice(-2),[other,entry])
  assert.equal(readback(result,pull(result.candidate)),'Recorded in this copy')
  assert.deepEqual(await plan(input),accepted)
  assert.equal(readback(accepted,pull(accepted.candidate)),'Recorded in this copy')

  for(const token of ['"x_code":9007199254740993,','"title":"hidden",']){
    const x=bind(base.replace('{','{'+token))
    for(const prepare of [previous,plan]) assert.deepEqual(await prepare(x),{state:'incomplete'})
  }
  for(const [state,edit] of [
    ['Read only',x=>x.writable=false],
    ['Owner required',x=>x.actor='Someone else'],
    ['Record changed',x=>x.current.recordRevision='v3'],
    ['Proposal mismatch',x=>x.proposal.operation='different']
  ]){
    const x=append([entry])
    edit(x)
    assert.deepEqual(await plan(x),{state})
  }
  console.log('PASS',path,'8 collisions twice, 2 independent preparations, 2 lossless checks, 4 prior checks')
}
