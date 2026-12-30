import assert from 'node:assert/strict'
import {readback as before} from './baseline.mjs'
import {describe} from './result.mjs'

export function checkHistory(prepared){
  const clone=structuredClone
  const encode=record=>JSON.stringify(record,null,2)+'\n'
  const {datasetId,path,owner}=prepared.expected
  const pull=task=>({datasetId,path,recordRevision:'fresh',recordText:encode(task)})
  const clean=clone(prepared)
  const source=JSON.parse(clean.expected.recordText)
  // Include distinct pre-existing rows even in the one-entry practice example.
  const earlier=[1,2].map(i=>({stage:'working',by:owner,owner,
    at:'2026-12-15T0'+i+':00:00Z',x_note:{revision:'r'+i}}))
  source.history.unshift(...earlier)
  clean.expected.recordText=encode(source)
  clean.candidate.history.unshift(...clone(earlier))
  const extra=clone(clean.candidate.history.at(-1))
  extra.operation=extra.proposal.operation='separate'
  const edits=[
    rows=>rows.push(extra),
    rows=>rows.splice(-1,0,extra),
    rows=>rows.shift(),
    rows=>rows[0].x_note.revision='r3',
    rows=>rows[0].by='Other',
    rows=>rows.splice(0,2,rows[1],rows[0])
  ]
  for(const edit of edits){
    const changed=clone(clean)
    edit(changed.candidate.history)
    const read=pull(changed.candidate)
    const saved=clone({changed,read,clean})
    assert.equal(before(changed,read),'Recorded in this copy')
    for(let i=0;i<2;i++){
      assert.deepEqual(describe(changed,read),{state:'Review draft history',path,owner,evidenceChanged:false})
      // Same bytes after a clean preparation mean the source changed later.
      assert.equal(describe(clean,read).state,'Review changes')
      const revised=clone(changed.candidate)
      revised.x_evidence.revision='r3'
      assert.deepEqual(describe(changed,pull(revised)),{state:'Review draft history',path,owner,evidenceChanged:true})
      assert.deepEqual(describe(changed,{...read,path:'other'}),{state:'Unverified'})
    }
    assert.deepEqual({changed,read,clean},saved)
  }
  const good=pull(clean.candidate)
  assert.equal(describe(clean,good).state,'Recorded in this copy')
  for(const text of ['{',encode({...source,id:'other'}),encode({...source,owner:'Other'}),
    encode({...source,history:'bad'}),encode({...source,schema:'other'})]){
    const broken=clone(clean)
    broken.expected.recordText=text
    assert.deepEqual(describe(broken,good),{state:'Unverified'})
  }
  for(const history of [undefined,null,[]]){
    const initial=clone(clean)
    initial.expected.recordText=encode({...source,history})
    initial.candidate.history=initial.candidate.history.slice(-1)
    assert.equal(describe(initial,pull(initial.candidate)).state,'Recorded in this copy')
  }
  console.log('PASS',path,'6 earlier false receipts blocked twice, 5 invalid bases withheld, 4 clean receipts')
}
