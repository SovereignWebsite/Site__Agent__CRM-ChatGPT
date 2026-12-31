import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {readback as previous} from './prior-owner.mjs'
import {describe} from './result.mjs'

export function checkOwner(clean,model){
  const {datasetId,path,owner}=clean.expected
  assert.equal(owner,'Design')
  assert.deepEqual(clean.reviewedAssignment,{owner,ownerId:null})
  const all=(t,h)=>{ t.owner=h.owner=h.proposal.owner='Dev' }
  const cases=[
    ['task',t=>t.owner='Dev'],
    ['entry',(t,h)=>h.owner='Dev'],
    ['proposal',(t,h)=>h.proposal.owner='Dev'],
    ['actor',(t,h)=>h.by='Dev'],
    ['all',all],
    ['missing',t=>delete t.owner],
    ['missing entry',(t,h)=>delete h.owner],
    ['missing proposal',(t,h)=>delete h.proposal.owner],
    ['person',t=>t.owner_id='unexpected'],
    ['space',t=>t.owner+=' '],
    ['unbound',(t,h,d)=>delete d.reviewedAssignment],
    ['wrong destination',(t,h,d)=>d.reviewedAssignment.owner='Dev'],
    ['unchanged',()=>{}],
    ['reviewed transfer',(t,h,d)=>{all(t,h);d.reviewedAssignment={owner:'Dev',ownerId:null}}]
  ]
  const tmp=mkdtempSync('./assignment-')
  try{
    for(const [i,[name,edit]] of cases.entries()){
      const draft=structuredClone(clean)
      const t=draft.candidate
      edit(t,t.history.at(-1),draft)
      const input=structuredClone(draft)
      const file=tmp+'/'+i+'.json'
      assert.ok(!Object.hasOwn(t,'reviewedAssignment'))
      writeFileSync(file,JSON.stringify(t,null,2)+'\n',{flag:'wx'})
      for(let pass=0;pass<2;pass++){
        const read={datasetId,path,recordRevision:'fresh',recordText:readFileSync(file,'utf8')}
        assert.equal(previous(draft,read),'Recorded in this copy',name)
        const report=describe(draft,read)
        if(name==='unchanged' || name==='reviewed transfer'){
          assert.equal(report.state,'Recorded in this copy')
          assert.equal(report.owner,'Design')
          assert.equal(report.assignedTo,name==='unchanged'?undefined:'Dev')
          assert.equal(report.next,clean.reviewedStep)
        }else{
          assert.deepEqual(report,{state:'Review assignment',owner,path,evidenceChanged:false},name)
          const revised=JSON.parse(read.recordText)
          revised.x_evidence.revision='r3'
          assert.deepEqual(describe(draft,{...read,recordText:JSON.stringify(revised)}),
            {...report,evidenceChanged:true})
          assert.deepEqual(describe(draft,{...read,path:'other'}),{state:'Unverified'})
        }
        if(name==='task'){
          assert.equal(describe(clean,read).state,'Review changes')
          assert.equal(describe(clean,read).owner,'Design')
        }
        if(model && ['task','all','unchanged','reviewed transfer'].includes(name)){
          const {crm,files,other}=model
          const vault=crm.readVault({...files,[path]:read.recordText},{vault_id:datasetId})
          const board=crm.taskBoard(vault,0)
          assert.equal(board.length,2)
          const row=board.find(r=>r.id===t.id)
          assert.equal(row.owner,name==='unchanged'?'Design':'Dev')
          assert.equal(row.next_step,t.next_step)
          assert.deepEqual(row.x_evidence,t.x_evidence)
          assert.deepEqual(vault.tasks.find(r=>r.id!==t.id),JSON.parse(files[other]))
        }
        assert.deepEqual(draft,input)
      }
    }
    console.log('PASS',path,'12 assignment warnings, unchanged and reviewed transfer twice',
      model?'with CRM board reopen':'on practice data')
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
