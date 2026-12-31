import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {describe,showResult} from './result.mjs'

function render(report){
  const parts=[]
  let label
  showResult({
    ownerDocument:{createElement(){return {}}},
    replaceChildren(...nodes){parts.push(...nodes.map(n=>n.textContent))},
    setAttribute(key,value){assert.equal(key,'aria-label');label=value},
    focus(){}
  },report)
  assert.equal(label,parts.join('. '))
  return parts.filter(line=>line.startsWith('Stage · '))
}

export async function verifyStages(input,plan,crm,other){
  const {path,datasetId,snapshot:{files}}=input.current
  const initial=structuredClone(input)
  const tmp=mkdtempSync('./receipts-')
  try{
    const seen=new Set()
    for(const {id,name} of crm.TASK_STAGES){
      const request=structuredClone(input)
      request.proposal.stage=request.origin.proposal.stage=id
      const draft=await plan(request)
      assert.equal(draft.state,'Prepared on copy')
      const file=tmp+'/'+seen.size+'.json'
      writeFileSync(file,JSON.stringify(draft.candidate,null,2)+'\n',{flag:'wx'})
      for(let i=0;i<2;i++){
        const recordText=readFileSync(file,'utf8')
        const read={datasetId,path,recordRevision:'fresh',recordText}
        const vault=crm.readVault({...files,[path]:recordText},{vault_id:datasetId})
        const row=crm.taskBoard(vault,0).find(t=>t.id===request.proposal.id)
        assert.equal(row.stage,id)
        assert.equal(row.open,!['done','parked'].includes(id))
        assert.deepEqual(vault.tasks.find(t=>t.id!==row.id),JSON.parse(files[other]))
        const report=describe(draft,read)
        assert.equal(report.state,'Recorded in this copy')
        assert.equal(report.recordedStage,row.stage)
        assert.deepEqual(render(report),['Stage · '+name])
        const changed=JSON.parse(recordText)
        changed.x_evidence.revision='r3'
        const edit=structuredClone(draft)
        edit.candidate.history.at(-1).proposal.reason+='!'
        const conflict=structuredClone(draft)
        conflict.candidate.stage=id==='done'?'waiting':'done'
        for(const [state,result] of [
          ['Review changes',describe(draft,{...read,recordText:JSON.stringify(changed,null,2)+'\n'})],
          ['Review changes',describe(draft,{...read,recordRevision:input.current.recordRevision})],
          ['Review decision',describe(edit,read)],
          ['Review stage',describe(conflict,read)],
          ['Unverified',describe(draft,{...read,path:other})]
        ]){
          assert.equal(result.state,state)
          assert.ok(!Object.hasOwn(result,'recordedStage'))
          assert.deepEqual(render(result),[])
          assert.deepEqual(render({...result,recordedStage:id}),[])
        }
      }
      seen.add(id)
    }
    assert.equal(seen.size,6)
    assert.deepEqual(input,initial)
    console.log('PASS',path,'6 stage names match CRM, 30 warnings omit stage, each read twice')
  }finally{rmSync(tmp,{recursive:true,force:true})}
}
