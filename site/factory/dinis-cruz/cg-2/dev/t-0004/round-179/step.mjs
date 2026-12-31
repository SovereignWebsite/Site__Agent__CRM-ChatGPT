import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {readback as original} from './old-reader.mjs'
import {describe} from './result.mjs'

export function checkStep(clean){
  const {datasetId,path,owner}=clean.expected
  const next=clean.reviewedStep
  assert.equal(next,'Confirm both dates')
  assert.ok(!Object.hasOwn(clean.candidate,'reviewedStep'))
  // A different legitimately reviewed value must work too.
  const other=structuredClone(clean)
  other.reviewedStep=other.candidate.next_step=
    other.candidate.history.at(-1).proposal.next_step='Wait for a reply'
  const pull=t=>({datasetId,path,recordRevision:'fresh',recordText:JSON.stringify(t,null,2)+'\n'})
  const alternate=describe(other,pull(other.candidate))
  assert.equal(alternate.state,'Recorded in this copy')
  assert.equal(alternate.next,other.reviewedStep)
  const mixed=structuredClone(clean)
  mixed.candidate.next_step='Wait for a reply'
  mixed.candidate.history.push(structuredClone(mixed.candidate.history.at(-1)))
  const collision=describe(mixed,pull(mixed.candidate))
  assert.equal(collision.state,'Review history')
  assert.ok(!Object.hasOwn(collision,'next'))
  const edits=[
    t=>t.next_step='Wait for a reply',
    (t,p)=>p.next_step='Wait for a reply',
    (t,p)=>t.next_step=p.next_step='Wait for a reply',
    t=>delete t.next_step,
    (t,p)=>delete p.next_step,
    (t,p)=>t.next_step=p.next_step=' ',
    (t,p)=>t.next_step=p.next_step=null,
    (t,p)=>t.next_step=p.next_step=42,
    t=>t.next_step+=' ',
    (t,p)=>p.next_step+='.',
    (t,p,d)=>delete d.reviewedStep
  ]
  const tmp=mkdtempSync('./step-')
  try{
    for(const [i,edit] of edits.entries()){
      const draft=structuredClone(clean)
      const t=draft.candidate
      edit(t,t.history.at(-1).proposal,draft)
      const saved=structuredClone({draft,clean})
      const file=tmp+'/'+i+'.json'
      writeFileSync(file,JSON.stringify(t,null,2)+'\n',{flag:'wx'})
      for(let pass=0;pass<2;pass++){
        const read={datasetId,path,recordRevision:'fresh',recordText:readFileSync(file,'utf8')}
        assert.equal(original(draft,read),'Recorded in this copy')
        assert.deepEqual(describe(draft,read),{state:'Review next step',path,owner,evidenceChanged:false})
        assert.deepEqual(describe(draft,{...read,datasetId:'another'}),{state:'Unverified'})
        assert.deepEqual(describe(draft,{...read,recordText:'{'}),{state:'Unverified'})
        const revised=JSON.parse(read.recordText)
        revised.x_evidence.revision='r3'
        assert.deepEqual(describe(draft,{...read,recordText:JSON.stringify(revised)}),
          {state:'Review next step',path,owner,evidenceChanged:true})
        const trusted=describe(clean,read)
        assert.equal(trusted.next,next)
        if(i===0) assert.equal(trusted.state,'Review changes')
        if(i===1) assert.equal(trusted.state,'Review history')
        assert.equal(trusted.state==='Recorded in this copy',i===edits.length-1)
        assert.deepEqual({draft,clean},saved)
      }
    }
    console.log('PASS',path,edits.length,'inconsistent or unbound preparations read twice, matching control confirmed')
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
