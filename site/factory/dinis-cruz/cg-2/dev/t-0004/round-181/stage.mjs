import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {readback as previous} from './prior-stage.mjs'
import {describe} from './result.mjs'

const recorded='Recorded in this copy'
const encode=t=>JSON.stringify(t,null,2)+'\n'
const complete=(t,h)=>{t.stage=h.stage=h.proposal.stage='done'}

export function checkStage(clean,model){
  const {datasetId,path,owner}=clean.expected
  assert.equal(clean.reviewedDecision.stage,'waiting')
  const stages=[
    ['task',t=>t.stage='done'],
    ['entry',(t,h)=>h.stage='done'],
    ['proposal',(t,h)=>h.proposal.stage='done'],
    ['all',complete],
    ['missing',t=>delete t.stage],
    ['parked',t=>t.stage='parked'],
    ['legacy',(t,h,d)=>delete d.reviewedDecision],
    ['unknown',(t,h,d)=>t.stage=h.stage=h.proposal.stage=d.reviewedDecision.stage='unknown']
  ]
  const decisions=[
    ['reason',(t,h)=>h.proposal.reason+='!'],
    ['requester',(t,h)=>h.proposal.requester='Different reviewer'],
    ['base',(t,h)=>h.proposal.base=t.updated_at],
    ['id',(t,h)=>h.proposal.id='t-0999'],
    ['timestamp',(t,h)=>t.updated_at=h.at='2026-12-30T10:00:00Z'],
    ['operation',(t,h)=>h.proposal.operation=h.operation='practice-02'],
    ['title',t=>t.title='Unexpected replacement'],
    ['evidence',t=>t.x_evidence.source='different'],
    ['extra',t=>t.extra=true]
  ]
  const cases=[
    ...stages.map(pair=>[...pair,'Review stage']),
    ...decisions.map(pair=>[...pair,'Review decision']),
    ['waiting',()=>{},recorded],
    ['done',(t,h,d)=>{complete(t,h);d.reviewedDecision.stage='done'},recorded]
  ]
  const tmp=mkdtempSync('./stage-')
  try{
    for(const [i,[name,edit,state]] of cases.entries()){
      const draft=structuredClone(clean)
      const t=draft.candidate
      edit(t,t.history.at(-1),draft)
      const before=structuredClone(draft)
      assert.ok(!Object.hasOwn(t,'reviewedDecision'))
      const file=tmp+'/'+i+'.json'
      writeFileSync(file,encode(t),{flag:'wx'})
      for(let pass=0;pass<2;pass++){
        const read={datasetId,path,recordRevision:'fresh',recordText:readFileSync(file,'utf8')}
        assert.equal(previous(draft,read),recorded,name)
        const report=describe(draft,read)
        assert.equal(report.state,state,name)
        if(state===recorded){
          assert.equal(report.entries,1)
          assert.equal(report.next,clean.reviewedStep)
        }else{
          assert.deepEqual(report,{state,owner,path,evidenceChanged:false},name)
        }
        const revised=JSON.parse(read.recordText)
        revised.x_evidence.revision='r3'
        const changed=describe(draft,{...read,recordText:encode(revised)})
        assert.equal(changed.evidenceChanged,true)
        assert.equal(changed.state,state===recorded?'Review changes':state)
        assert.deepEqual(describe(draft,{...read,path:'other'}),{state:'Unverified'})
        assert.deepEqual(describe(draft,{...read,recordText:'{'}),{state:'Unverified'})
        if(name==='task') assert.equal(describe(clean,read).state,'Review changes')
        if(model && ['task','all','parked','waiting','done'].includes(name)){
          const {crm,files,other}=model
          const vault=crm.readVault({...files,[path]:read.recordText},{vault_id:datasetId})
          const board=crm.taskBoard(vault,0)
          assert.equal(board.length,2)
          const row=board.find(r=>r.id===t.id)
          assert.equal(row.stage,t.stage)
          assert.equal(row.open,name==='waiting')
          assert.equal(row.history.at(-1).proposal.stage,['all','done'].includes(name)?'done':'waiting')
          assert.deepEqual(row.x_evidence,t.x_evidence)
          assert.deepEqual(vault.tasks.find(r=>r.id!==t.id),JSON.parse(files[other]))
        }
        assert.deepEqual(draft,before)
      }
    }
    console.log('PASS',path,stages.length,'stage warnings,',decisions.length,
      'decision warnings, waiting and reviewed done twice',model?'with board reopen':'on practice data')
  }finally{rmSync(tmp,{recursive:true,force:true})}
}

export async function checkCompletion(input,plan,crm){
  const done=structuredClone(input)
  done.proposal.stage='done'
  assert.deepEqual(await plan(done),{state:'Proposal mismatch'})
  done.origin.proposal.stage='done'
  const prepared=await plan(done)
  assert.equal(prepared.state,'Prepared on copy')
  assert.equal(prepared.reviewedDecision.stage,'done')
  const {datasetId,path,recordText}=prepared.expected
  const text=encode(prepared.candidate)
  assert.equal(describe(prepared,{datasetId,path,recordRevision:'v2',recordText:text}).state,recorded)
  const files={...done.current.snapshot.files,[path]:text}
  const board=crm.taskBoard(crm.readVault(files,{vault_id:datasetId}),0)
  const row=board.find(r=>r.id===done.proposal.id)
  assert.equal(row.stage,'done')
  assert.equal(row.open,false)
  assert.deepEqual(row.x_flags,JSON.parse(recordText).x_flags)
  assert.deepEqual(row.x_evidence,JSON.parse(recordText).x_evidence)
  console.log('PASS',path,'unreviewed completion blocked, reviewed completion prepared and closed on copy')
}
