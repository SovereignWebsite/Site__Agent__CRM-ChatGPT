import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import * as crm from './crm.mjs'
import {copy} from './copies.mjs'
import fixture from './retry-fixture.cjs'
import {apply,verify} from './adapter.mjs'
import {plan} from './plan.mjs'

const at='2026-12-29T09:30:00Z'
const encode=r=>JSON.stringify(r,null,2)+'\n'
const clone=x=>structuredClone(x)
const proposalFor=task=>({
  schema:'crm.change-proposal/1',id:task.id,base:task.updated_at,owner:task.owner,
  requester:'Practice reviewer',stage:'waiting',next_step:'Confirm both dates',
  reason:'Awaiting a reply',operation:'practice-01'
})

// Fresh process, known synthetic names only. No paths come from a proposal.
if(process.argv[2]==='--read'){
  const root=process.argv[3]
  assert.ok(['crm','board'].includes(root))
  const {path,other,files:before}=copy(root)
  const files=Object.fromEntries(['manifest.json',path,other].map(p=>
    [p,readFileSync(root+'-copy/'+p,'utf8')]))
  assert.equal(files[other],before[other])
  const vault=crm.readVault(files,{vault_id:'alpha001'})
  const board=crm.taskBoard(vault,Date.parse(at))
  assert.equal(board.length,2)
  const prior=JSON.parse(before[path])
  const row=board.find(x=>x.id===prior.id)
  const proposal=proposalFor(prior)
  const appended={stage:proposal.stage,by:prior.owner,owner:prior.owner,
    at,operation:proposal.operation,proposal}
  assert.deepEqual(JSON.parse(files[path]),{...prior,stage:proposal.stage,
    next_step:proposal.next_step,updated_at:at,history:[...prior.history,appended]})
  assert.equal(row.owner,prior.owner)
  assert.equal(row.stage,proposal.stage)
  assert.equal(row.next_step,proposal.next_step)
  assert.equal(crm.taskPath(vault,row.id),path)
  assert.deepEqual(row.x_flags,prior.x_flags)
  assert.deepEqual(row.x_evidence,prior.x_evidence)
  assert.deepEqual(row.history.slice(0,-1),prior.history)
  assert.equal(row.history.filter(h=>h.operation===proposal.operation).length,1)
  assert.equal(await verify(async()=>row,proposal),'recorded in pulled history')
  process.exit(0)
}

fixture(process.argv[2])
for(const root of ['crm','board']){
  const {path,other,list,files}=copy(root)
  files['manifest.json']=encode(root==='board'?{layout:crm.BOARD_LAYOUT}:{})
  const original=JSON.parse(files[path])
  const proposal=proposalFor(original)
  const binding={datasetId:'alpha001',path,recordRevision:'v1'}
  const origin={...binding,recordText:files[path],proposal:clone(proposal)}
  const current={...binding,snapshot:{list,files}}
  const input={origin,current,proposal,actor:original.owner,writable:true,now:at}
  const pristine=clone(input)
  const accepted=await plan(input)
  assert.equal(accepted.state,'Prepared on copy')
  assert.deepEqual(input,pristine)
  const changed=clone(original)
  changed.x_evidence.revision='r3'
  assert.equal(changed.updated_at,proposal.base)
  // Control: a separate read has already advanced by the time apply runs.
  let attempts=0
  const status=await apply({
    actor:input.actor,writable:true,
    latest:async()=>({record:clone(changed),version:'v2'}),
    compareAndSwap:async(id,version,candidate)=>{
      assert.equal(version,'v2')
      assert.equal(candidate.x_evidence.revision,'r3')
      attempts++
      return true
    }
  },proposal,at)
  assert.equal(status,'pending verification')
  assert.equal(attempts,1)
  console.log('CONTROL',root,'adapter alone used v2 after review of v1')

  // The adapter already catches a later race, after its own latest read.
  await assert.rejects(()=>apply({
    actor:input.actor,writable:true,
    latest:async()=>({record:clone(original),version:'v1'}),
    compareAndSwap:async(id,version)=>version==='v2'
  },proposal,at),/concurrent update/)
  const cases=[
    ['Source unknown',x=>delete x.origin],
    ['Record bytes changed',x=>delete x.origin.recordText],
    ['Record bytes changed',x=>x.current.snapshot.files[path]+=' '],
    ['Different record',x=>x.current.path=other],
    ['Different record',x=>{
      const alternate=root==='crm'?'board':'crm'
      const twin=copy(alternate)
      twin.files['manifest.json']=encode(alternate==='board'?{layout:crm.BOARD_LAYOUT}:{})
      x.current.path=twin.path
      x.current.snapshot={files:twin.files,list:twin.list}
    }],
    ['incomplete',x=>x.current.snapshot.list.push(path)],
    ['Record changed',x=>{x.current.recordRevision='v2'; x.current.snapshot.files[path]=encode(changed)}],
    ['Record changed',x=>x.current.recordRevision='v3'],
    ['Record bytes changed',x=>x.current.snapshot.files[path]=encode(changed)],
    ['Different dataset',x=>x.current.datasetId='beta0002'],
    ['Source record mismatch',x=>x.origin.path='another/tasks/t-0042.json'],
    ['Revision unavailable',x=>delete x.current.recordRevision],
    ['Proposal mismatch',x=>x.proposal.reason='Changed after review'],
    ['Owner required',x=>x.actor='Dev'],
    ['Read only',x=>x.writable=false],
    ['unavailable',x=>x.current.snapshot.list=null],
    ['incomplete',x=>delete x.current.snapshot.files[other]],
    ['incomplete',x=>{delete x.current.snapshot.files[path];delete x.current.snapshot.files[other]}],
    ['empty',x=>x.current.snapshot={list:[],files:{}}]
  ]
  for(const [state,alter] of cases){
    const x=clone(input)
    alter(x)
    const before=clone(x)
    assert.deepEqual(await plan(x),{state},state)
    assert.deepEqual(x,before)
  }

  // Synthetic single-process store. Compare and update synchronously.
  function commit(x,{expected:e,candidate}){
    const c=x.current
    if(x.writable!==true || x.actor!==e.owner || c.datasetId!==e.datasetId ||
       c.path!==e.path || c.recordRevision!==e.recordRevision ||
       c.snapshot.files[e.path]!==e.recordText) return false
    c.snapshot.files[e.path]=encode(candidate)
    c.recordRevision='committed'
    return true
  }
  for(const race of [x=>x.current.recordRevision='v2',x=>x.current.datasetId='beta0002',
    x=>x.current.path=other,x=>x.actor='Dev',x=>x.writable=false,
    x=>x.current.snapshot.files[path]=encode(changed)]){
    const x=clone(input)
    race(x)
    const before=clone(x)
    assert.equal(commit(x,accepted),false)
    assert.deepEqual(x,before)
  }
  // The unchanged base cannot prove that a prepared action was applied.
  assert.equal(await verify(async()=>original,proposal),'unverified')
  assert.equal(await verify(async()=>null,proposal),'unverified')
  const store=clone(input)
  assert.ok(commit(store,accepted))
  // A missing acknowledgement must not append the same operation twice.
  assert.equal(commit(store,accepted),false)
  assert.deepEqual(await plan(store),{state:'Record changed'})
  for(const [name,text] of Object.entries(store.current.snapshot.files)){
    const dest=root+'-copy/'+name
    mkdirSync(dirname(dest),{recursive:true})
    writeFileSync(dest,text,{flag:'wx'})
  }
  for(let i=0;i<2;i++) execFileSync(process.execPath,[
    fileURLToPath(import.meta.url),'--read',root],{stdio:'inherit'})
  console.log('PASS',root,cases.length,'preparation blocks, 6 commit races, 1 operation, 2 independent process reads')
}
