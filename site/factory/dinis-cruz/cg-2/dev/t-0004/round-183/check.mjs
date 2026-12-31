import assert from 'node:assert/strict'
import {example,encode} from './example.mjs'
import {commit} from './control.mjs'
import {plan} from './plan.mjs'
import {describe} from './result.mjs'
import * as crm from './crm.mjs'

for(const root of ['crm','board']){
  const host=example(root)
  const prepared=await plan(host)
  assert.equal(prepared.state,'Prepared on copy')
  const changed=structuredClone(prepared)
  changed.candidate.stage='done'
  const store=structuredClone(host)
  assert.ok(commit(store,changed))
  const {datasetId,path,recordRevision,snapshot:{files}}=store.current
  const board=crm.taskBoard(crm.readVault(files,{vault_id:datasetId}),0)
  assert.equal(board.find(row=>row.id==='t-0042').open,false)
  assert.equal(describe(changed,{datasetId,path,recordRevision,recordText:files[path]}).state,'Review stage')
  console.log('CONTROL',root,'changed draft closed the copied task before the receipt warned')
}

import {reviewCopy} from './review-copy.mjs'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
const clone=structuredClone
for(const root of ['crm','board']){
  const original=example(root)
  const {path,datasetId}=original.current
  const other=root+'/tasks/t-0043.json'
  const cases=[
    ['Check permission',x=>x.actor='Dev'],
    ['Check permission',x=>x.writable=false],
    ['Review changed',x=>x.proposal.stage='done'],
    ['Review changed',x=>x.origin.proposal.reason+='!'],
    ['Source changed',x=>x.current.path=other],
    ['Source changed',x=>x.current.datasetId='beta0002'],
    ['Source changed',x=>x.current.recordRevision='v2'],
    ['Reload source',(_,s)=>delete s.files[path]],
    ['Reload source',(_,s)=>delete s.files[other]],
    ['Reload source',(_,s)=>s.files[other]+=' '],
    ['Reload source',(_,s)=>s.files[path]=s.files[path].replace('r2','r3')],
    ['Reload source',(_,s)=>s.files['manifest.json']='{}'],
    ['Reload source',(_,s)=>s.list=null],
    ['Reload source',(_,s)=>s.list.push(path)],
    ['Reload source',(_,s)=>{s.list=[path];delete s.files[other]}]
  ]
  for(const [state,change] of cases){
    const live=clone(original)
    const r=await reviewCopy(live)
    change(live,live.current.snapshot)
    const before=clone(live)
    assert.deepEqual(r.saveCopy(live,r.preview),{state})
    assert.deepEqual(live,before)
    assert.deepEqual(r.saveCopy(original,r.preview),{state:'Review expired'})
  }
  for(const edit of [t=>t.stage='done',t=>t.owner='Dev',t=>t.next_step='Different',
      t=>t.history.pop(),t=>t.history[0].by='Dev',t=>t.x_evidence.revision='r3',
      t=>delete t.x_flags,t=>{const h=t.history.at(-1);t.stage=h.stage=h.proposal.stage='done'}]){
    const r=await reviewCopy(original)
    const t=JSON.parse(r.preview)
    edit(t)
    r.preview=encode(t)
    assert.deepEqual(r.saveCopy(original,r.preview),{state:'Draft changed'})
  }
  const incomplete=clone(original)
  delete incomplete.current.snapshot.files[other]
  assert.deepEqual(await reviewCopy(incomplete),{state:'incomplete'})
  for(const {id} of crm.TASK_STAGES){
    const live=example(root,id)
    const r=await reviewCopy(live)
    assert.equal(r.state,'Ready to compare')
    live.current.snapshot.list.reverse()
    const before=clone(live)
    const saved=r.saveCopy(live,r.preview)
    assert.equal(saved.state,'Pending verification')
    assert.deepEqual(live,before)
    assert.deepEqual(r.saveCopy(live,r.preview),{state:'Review expired'})
    assert.deepEqual(saved.files,{...before.current.snapshot.files,[path]:r.preview})
    const dir=mkdtempSync('./saved-')
    try{
      const file=dir+'/task.json'
      writeFileSync(file,saved.files[path],{flag:'wx'})
      for(let n=0;n<2;n++){
        const recordText=readFileSync(file,'utf8')
        const read={path,datasetId,recordRevision:'v2',recordText}
        const row=crm.taskBoard(crm.readVault({...saved.files,[path]:recordText},{vault_id:datasetId}),0)
          .find(t=>t.id==='t-0042')
        assert.equal(row.open,!['done','parked'].includes(id))
        assert.equal(row.stage,id)
        assert.equal(row.history.length,2)
        assert.deepEqual(row.x_flags,JSON.parse(live.origin.recordText).x_flags)
        assert.equal(saved.check(read).recordedStage,id)
        assert.equal(saved.check({...read,recordRevision:'v1'}).state,'Review changes')
        assert.equal(saved.check({...read,recordText:recordText.replace('r2','r3')}).state,'Review changes')
        assert.deepEqual(saved.check({...read,path:other}),{state:'Unverified'})
      }
    }finally{rmSync(dir,{recursive:true,force:true})}
  }
  assert.deepEqual(original,example(root))
  console.log('PASS',root,cases.length,'host changes, 8 preview changes blocked, 6 stages reopened twice')
}
