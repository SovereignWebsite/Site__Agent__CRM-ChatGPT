// Disposable single-writer simulation. A separate Node process reopens each snapshot.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {applyReviewed} from './reviewed.mjs'
import {readBack} from './readback.mjs'
import {verify} from './adapter.mjs'

const reader=`
  const {readFileSync}=require('node:fs')
  const {createHash}=require('node:crypto')
  const raw=readFileSync('snapshot.json')
  const state=JSON.parse(raw)
  state.recordRevision=createHash('sha256').update(raw).digest('hex')
  process.stdout.write(JSON.stringify(state))
`
const id='t-0043', owner='Dev', base='2026-12-16T09:05:00Z', at='2026-12-19T12:00:00Z'
const task={schema:'crm.task/1',id,owner,title:'Example',updated_at:base,stage:'working',
  next_step:'Review plan',custom:{order:[2,1],rank:0,flag:false,unused:null},history:[]}
const proposal={schema:'crm.change-proposal/1',id,owner,base,requester:'Design',stage:'working',
  next_step:'Check revision',reason:'New plan',operation:'example-42'}

for(const dir of ['crm','board'])test(dir+' independent disk reads',async t=>{
  const root=mkdtempSync('readback-')
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const save=value=>writeFileSync(root+'/snapshot.json',JSON.stringify(value))
  const pull=()=>JSON.parse(execFileSync(process.execPath,['-e',reader],
    {cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}))
  const scope={path:dir+'/tasks/'+id+'.json',datasetId:'example'}
  const before={...scope,record:task}
  save(before)
  const origin={...scope,proposal,recordRevision:pull().recordRevision}
  let intent,writes=0
  const store={actor:owner,writable:true,latest:()=>{
    const s=pull()
    return {...s,version:s.recordRevision}
  },compareAndSwap:(key,v,record)=>{
    if(key!==id||v!==pull().recordRevision)return false
    intent=structuredClone({...scope,proposal,record})
    save({...scope,record})
    writes++
    return true
  }}
  assert.equal(await applyReviewed(store,origin,proposal,at),'pending verification')
  assert.equal(await applyReviewed(store,origin,proposal,at),'already recorded')
  assert.equal(writes,1)
  const current=pull()
  const r=current.record
  assert.deepEqual(r.custom,task.custom)
  const again=record=>({...scope,record})
  const [receipt]=r.history
  for(const [name,state,expected] of [
    ['exact',again(r),'matches read-back'],
    ['different key order',again(Object.fromEntries(Object.entries(r).reverse())),'matches read-back'],
    ['same time, later next step',again({...r,next_step:'Another step'}),'history only'],
    ['same time, missing extension',again({...r,custom:undefined}),'history only'],
    ['reordered array',again({...r,custom:{...r.custom,order:[1,2]}}),'history only'],
    ['deleted after save',again({...r,deleted:{at,by:owner}}),'history only'],
    ['old read',before,'unverified'],
    ['another dataset',{...again(r),datasetId:'other'},'unverified'],
    ['moved',{...again(r),path:(dir==='crm'?'board':'crm')+'/tasks/'+id+'.json'},'unverified'],
    ['duplicated receipt',again({...r,history:[receipt,receipt]}),'unverified'],
    ['edited receipt',again({...r,history:[{...receipt,proposal:{...proposal,extra:true}}]}),'unverified'],
    ['missing receipt',again({...r,history:[]}),'unverified']
  ])await t.test(name,async()=>{
    save(state)
    if(expected==='history only')assert.equal(await verify(()=>pull().record,proposal),'recorded in pulled history')
    assert.equal(await readBack(intent,pull),expected)
  })
  await t.test('failed read, missing revision and recovery',async()=>{
    rmSync(root+'/snapshot.json')
    assert.equal(await readBack(intent,pull),'unverified')
    save(again(r))
    assert.equal(await readBack(intent,()=>({...pull(),recordRevision:''})),'unverified')
    assert.equal(await readBack(intent,pull),'matches read-back')
  })
})
