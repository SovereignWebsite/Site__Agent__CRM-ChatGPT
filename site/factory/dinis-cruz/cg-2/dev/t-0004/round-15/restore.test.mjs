// From an isolated Tool PR 14 checkout with this study in its root.
// All record changes below are in memory. No VFS or filesystem writes.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './crm/model/crm.mjs'
import {proposeTask} from './crm/llm/tools.mjs'
import {nextTaskId} from './reserve.mjs'

const at = minute => ({by:'Dev',at:'2026-12-17T08:0'+minute+':00Z'})
for(const stored of ['crm','board'])for(const current of ['crm','board']){
  test('Restore deleted '+stored+' task with current layout '+current,()=>{
    const files={}
    const model=()=>crm.readVault(files)
    const layout=prefix=>{files['manifest.json']=JSON.stringify({
      schema:'crm.vault/1',synthetic:true,layout:prefix==='board'?'board/1':undefined
    })}
    const put=([file])=>{files[file.path]=file.text;return file.path}
    layout(stored)
    const id='org-task0001'
    const original=put(crm.taskFile(model(),{id,title:'Original',owner:'Dev',...at(0)}))
    assert.equal(original,stored+'/tasks/'+id+'.json')
    put(crm.deleteRecordFiles(model(),'task',id,at(1)))
    const retained=files[original]
    layout(current)
    const v=model()
    assert.equal(v.tasks.length,0)
    assert.equal(v.gone.task[0].id,id)
    const args={title:'New work',owner:'Dev'}
    const baseline=proposeTask(v,args,{crm,now:Date.parse(at(2).at)})
    // This assertion deliberately reproduces the conflict at the pinned head.
    assert.equal(baseline.proposal.path,original)
    const newId=nextTaskId(v)
    const fresh=crm.taskFile(v,{...args,id:newId,...at(2)})
    assert.equal(newId,'org-task0002')
    assert.equal(fresh[0].path,current+'/tasks/org-task0002.json')
    assert.ok(!Object.hasOwn(files,fresh[0].path))
    put(fresh)
    assert.equal(files[original],retained)
    assert.equal(put(crm.restoreRecordFiles(model(),'task',id,at(3))),original)
    const after=model()
    assert.equal(after.tasks.length,2)
    const restored=after.tasks.find(t=>t.id===id)
    assert.equal(restored.title,'Original')
    assert.deepEqual(restored.history.slice(-2).map(h=>h.change),['deleted','restored'])
    assert.equal(after.tasks.find(t=>t.id===newId).title,'New work')
    assert.equal(nextTaskId(after),'org-task0003')
  })
}

test('Keep separate ID families and skip occupied paths',()=>{
  assert.equal(nextTaskId({tasks:[{id:'t-0043'}]}),'org-task0001')
  assert.equal(nextTaskId({tasks:[{id:'org-task0004'}],gone:{task:[{id:'org-task0006'}]}}),'org-task0007')
  assert.equal(nextTaskId({board_paths:{tasks:new Map([['org-task9999','board/tasks/org-task9999.json']])}}),'org-task10000')
})
