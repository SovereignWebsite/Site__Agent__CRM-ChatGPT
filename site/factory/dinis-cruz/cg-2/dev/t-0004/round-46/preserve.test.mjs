// Node 24. Only disposable model exports. The direct dev control is unmodified.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as original from './dev/crm/model/crm.mjs'
const crm=await import(process.env.PLAIN_MODEL==='1'?'./plain/crm/model/crm.mjs':'./study/crm/model/crm.mjs')
import {applyReviewed} from './reviewed.mjs'
import {apply} from './adapter.mjs'

const id='t-0043',owner='Dev',base='2026-12-16T09:05:00Z'
const at='2026-12-17T09:05:00Z',actor={by:owner,at}
const extension={label:'Keep',values:[false,0,null,'',{'order':[2,1]}]}
const task={schema:'crm.task/1',id,title:'Agenda',owner,stage:'waiting',waiting_on:'Design',
  next_step:'Check dates',next_step_due:'2026-12-19',scheduled_for:'2026-12-18',
  refs:['evidence/agenda.md'],done_when:{kind:'mark_done'},history:[],updated_at:base,
  extension,rank:0,flag:false,unused:null}
const proposal={schema:'crm.change-proposal/1',id,owner,base,requester:'Design',stage:'waiting',
  next_step:'Review options',reason:'Changed dates',operation:'op-example'}

for(const dir of ['board','crm']){
  const path=dir+'/tasks/'+id+'.json'
  const load=(record=task)=>crm.readVault({[path]:JSON.stringify(record),
    'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,layout:dir==='crm'?'board/1':undefined})})
  const check=file=>{
    assert.equal(file.path,path)
    const saved=load(JSON.parse(file.text)).tasks[0]
    assert.deepEqual(saved,file.record)
    for(const key of ['extension','rank','flag','unused'])assert.deepEqual(saved[key],task[key])
    return saved
  }
  test(dir+' · stored fields survive, untrusted additions do not',()=>{
    const v=load(),before=structuredClone(v.tasks)
    const change={...task,...actor,extension:{label:'replace'},added:'not part of the schema',next_step:'Recheck'}
    assert.equal(original.taskFile(v,change)[0].record.extension,undefined)
    const saved=check(crm.taskFile(v,change)[0])
    assert.equal(saved.next_step,'Recheck')
    assert.ok(!Object.hasOwn(saved,'added'))
    assert.deepEqual(v.tasks,before)
    assert.equal(crm.taskFile(v,{...change,id:'t-fresh'})[0].record.extension,undefined)
  })
  test(dir+' · clearing fields and leaving waiting still work',()=>{
    const saved=check(crm.taskFile(load(),{...task,...actor,stage:'working',scheduled_for:'',
      next_step:'',next_step_due:'',refs:[],done_when:null})[0])
    for(const key of ['waiting_on','scheduled_for','next_step','next_step_due','refs','done_when'])
      assert.ok(!Object.hasOwn(saved,key),key)
    assert.equal(saved.history.length,1)
  })
  test(dir+' · edit and claim preserve existing extensions',()=>{
    const v=load()
    const edit=check(crm.editTaskFiles(v,id,{title:'Review',rank:99},actor)[0])
    assert.equal(edit.title,'Review')
    assert.deepEqual(edit.history.at(-1).fields,['title'])
    v.people=[{id:'reviewer',name:'Reviewer'}]
    const claim=check(crm.claimTaskFile(v,id,{person:'reviewer',at})[0])
    assert.equal(claim.owner,'Reviewer')
    assert.equal(claim.history.length,1)
    const [deleted]=crm.deleteRecordFiles(v,'task',id,actor)
    assert.throws(()=>crm.editTaskFiles(load(deleted.record),id,{title:'Wrong'},actor),/deleted/)
  })
  test(dir+' · canonical records remain byte compatible',()=>{
    const {extension,rank,flag,unused,...plain}=task
    const v=load(plain)
    assert.deepEqual(crm.taskFile(v,{...plain,...actor}),original.taskFile(v,{...plain,...actor}))
  })
}

function scenario(){
  const origin={datasetId:'sample',path:'crm/tasks/'+id+'.json',recordRevision:'r1',proposal}
  let current={datasetId:origin.datasetId,path:origin.path,recordRevision:'r1',version:1,record:structuredClone(task)}
  let writes=0
  const store={actor:owner,writable:true,latest:async()=>structuredClone(current),
    compareAndSwap:async(key,version,record)=>{
      if(key!==id||version!==current.version)return false
      current={...current,version:version+1,recordRevision:'r2',record}
      writes++
      return true
    }}
  return {store,origin,change:fields=>{current={...current,...fields}},count:()=>writes,
    save:()=>applyReviewed(store,origin,proposal,at)}
}
test('a change before latest can share the reviewed timestamp',async()=>{
  const next={record:{...task,next_step:'Another edit'},recordRevision:'r2',version:2}
  const control=scenario()
  control.change(next)
  assert.equal(await apply(control.store,proposal,at),'pending verification')
  const s=scenario()
  s.change(next)
  await assert.rejects(s.save(),/Record changed/)
  assert.equal(s.count(),0)
})
for(const [reason,change] of [
  ['Different dataset',{datasetId:'other'}],['Different record',{path:'board/tasks/t-0043.json'}],
  ['Revision unavailable',{recordRevision:''}],['No writable revision',{version:null}],
  ['No writable revision',{record:{...task,deleted:{at,by:owner}}}]
])test('reject '+reason+' '+Object.keys(change)[0],async()=>{
  const s=scenario()
  s.change(change)
  await assert.rejects(s.save(),new RegExp(reason))
  assert.equal(s.count(),0)
})
test('compare-and-swap uses the revision that actually passed review',async()=>{
  const s=scenario(),read=s.store.latest
  s.store.latest=async()=>{const old=await read();s.change({version:2,recordRevision:'r2'});return old}
  await assert.rejects(s.save(),/concurrent update/)
  assert.equal(s.count(),0)
})
test('idempotent retry, wrong owner, read only and edited proposal',async()=>{
  const s=scenario()
  s.store.writable=false
  await assert.rejects(s.save(),/read only/)
  s.store.writable=true
  s.store.actor='Other'
  await assert.rejects(s.save(),/owner required/)
  s.store.actor=owner
  assert.equal(await s.save(),'pending verification')
  assert.equal(await s.save(),'already recorded')
  await assert.rejects(applyReviewed(s.store,s.origin,{...proposal,reason:'Different'},at),/Proposal mismatch/)
  assert.equal(s.count(),1)
})
for(const retained of ['none','crm','board']){
  test('reject ambiguous IDs across folders, retained in '+retained,()=>{
    const files={}
    for(const dir of ['crm','board']){
      files[dir+'/tasks/'+id+'.json']=JSON.stringify({...task,extension:{dir},
        ...(dir===retained?{deleted:{at,by:owner}}:{})})
    }
    const v=crm.readVault(files)
    assert.throws(()=>crm.taskFile(v,{...task,...actor}),/duplicated or retained/)
  })
}
test('a retained file alone cannot be reused by the task writer',()=>{
  const v=crm.readVault({['crm/tasks/'+id+'.json']:JSON.stringify({...task,deleted:{at,by:owner}})})
  assert.throws(()=>crm.taskFile(v,{...task,...actor}),/retained/)
})
