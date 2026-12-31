import assert from 'node:assert/strict'
import {example} from './example.mjs'
import {reviewCopy} from './review-copy.mjs'
import {verifyRead} from './verify-read.mjs'
import {reader} from './reader.mjs'
import * as crm from './crm.mjs'

for(const root of ['crm','board']) for(const stage of ['waiting','done']){
  const host=example(root,stage)
  const {path,datasetId}=host.current
  const other=root+'/tasks/t-0043.json'
  const review=await reviewCopy(host)
  const saved=review.saveCopy(host,review.preview)
  assert.equal(saved.state,'Pending verification')
  const before=structuredClone(saved.files)
  const observed={path,datasetId,recordRevision:'v2'}
  const reads=[]
  const vfs={
    async list(){return [...Object.keys(saved.files),'subvaults/ui/index.html',
      'crm-ui-fallback/index.html',path+'/note.txt'].map(path=>({path}))},
    async readText(name){reads.push(name);return saved.files[name]}
  }
  function reject(...names){
    return {...vfs,async readText(name){
      if(names.includes(name)) throw new Error('not read')
      return vfs.readText(name)
    }}
  }
  const missingBoth=reject(path,other)
  // Control for the viewer's null filtering before task coverage is checked.
  const raw=await reader(missingBoth).readSome([path,other],()=>{})
  assert.deepEqual(raw,{[path]:null,[other]:null})
  const remaining=Object.fromEntries(Object.entries(raw).filter(([,text])=>text!==null))
  assert.equal(crm.taskBoard(crm.readVault(remaining),0).length,0)
  const cases=[
    [reject(other),'incomplete'],[reject(path),'incomplete'],[missingBoth,'incomplete'],
    [reject('manifest.json'),'incomplete'],
    [{...vfs,readText:async name=>name===other?'{':saved.files[name]},'incomplete'],
    [{...vfs,readText:async name=>name==='manifest.json'?'null':saved.files[name]},'incomplete'],
    [{...vfs,list:async()=>null},'unavailable'],
    [{...vfs,list:async()=>{throw new Error('no listing')}},'unavailable'],
    [{...vfs,list:async()=>[{path:other},{path:'manifest.json'}]},'missing'],
    [{...vfs,list:async()=>[]},'empty']
  ]
  for(const [source,state] of cases){
    const result=await verifyRead(source,observed,()=>assert.fail('premature receipt'))
    assert.deepEqual(result,state==='empty'?{state,total:0}:{state})
    // A fresh attempt must list and read both tasks, even the earlier success.
    reads.length=0
    let listings=0
    const recovery=await verifyRead({...vfs,list:async()=>{listings++;return vfs.list()}},observed,saved.check)
    assert.equal(listings,1)
    assert.deepEqual(reads.sort(),[path,other,'manifest.json'].sort())
    assert.equal(recovery.total,2)
    assert.equal(recovery.report.recordedStage,stage)
    assert.equal(recovery.report.entries,1)
  }
  for(const obs of [{...observed,datasetId:'beta0002'},{...observed,recordRevision:''}]){
    assert.deepEqual(await verifyRead(vfs,obs,saved.check),{state:'unverified'})
  }
  const newer={...vfs,readText:async name=>saved.files[name].replace('r2','r3')}
  const revised=await verifyRead(newer,observed,saved.check)
  assert.equal(revised.report.state,'Review changes')
  assert.ok(revised.report.evidenceChanged && !Object.hasOwn(revised.report,'recordedStage'))
  const stale=await verifyRead(vfs,{...observed,recordRevision:'v1'},saved.check)
  assert.equal(stale.report.state,'Review changes')
  assert.deepEqual(saved.files,before)
  assert.deepEqual(review.saveCopy(host,review.preview),{state:'Review expired'})
  console.log('PASS',root,stage,cases.length,'failed, missing or empty reads and recoveries, one saved operation')
}
