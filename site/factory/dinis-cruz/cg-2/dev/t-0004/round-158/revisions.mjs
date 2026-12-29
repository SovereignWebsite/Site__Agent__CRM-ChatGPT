import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {captureTask, previewCaptured, taskCoverage} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'

const id='alpha001'
for(const root of ['crm','board']){
  const first=copy(root)
  const {path,other,request}=first
  const draft=(snapshot,title,at=request.at)=>{
    const base=captureTask(crm,id,snapshot,path)
    const {text}=previewCaptured(crm,id,snapshot,base,{...request,title,at})
    const json=JSON.stringify({...base,text},null,2)+'\n'
    return {text,check:fresh=>checkDownload(crm,id,fresh,json)}
  }
  for(const missing of [[other],[path,other]]){
    const partial=copy(root)
    for(const key of missing) delete partial.files[key]
    assert.deepEqual(taskCoverage(crm,partial),{state:'incomplete'})
    assert.throws(()=>draft(partial,'Confirm Monday'))
  }
  const empty=taskCoverage(crm,{list:[],files:{}})
  assert.equal(empty.state,'empty')
  assert.equal(empty.open,0)
  const recovered=copy(root)
  assert.equal(taskCoverage(crm,recovered).open,2)
  const monday=draft(first,'Confirm Monday')
  assert.equal(monday.check(recovered),'same base')
  recovered.files[path]=monday.text
  assert.equal(monday.check(recovered),'same text')
  const tuesday=draft(recovered,'Confirm Tuesday','2026-12-22T09:01:00Z')
  assert.equal(tuesday.check(recovered),'same base')
  const updated=JSON.parse(monday.text)
  assert.equal(updated.x_evidence.revision,'r2')
  updated.x_evidence.revision='r3'
  recovered.files[path]=JSON.stringify(updated,null,2)+'\n'
  for(const proposal of [monday,tuesday]){
    assert.equal(proposal.check(recovered),'source changed')
    assert.equal(proposal.check(structuredClone(recovered)),'source changed')
  }
  console.log('PASS',root,'failed reads, empty list, recovery, both older drafts stale at r3')
}
