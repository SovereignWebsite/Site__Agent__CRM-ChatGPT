// Synthetic conflict cases. No filesystem, network, or persistent writer.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localSuggestions} from './suggestions.mjs'
import * as crm from './single/crm/model/crm.mjs'
import {proposeTask} from './single/crm/llm/tools.mjs'
const manifest=layout=>JSON.stringify({schema:'crm.vault/1',synthetic:true,layout:layout==='board'?'board/1':undefined})
const stamp=i=>({by:'Dev',at:'2026-12-17T08:0'+i+':00Z'})
const draft=(v,title)=>proposeTask(v,{title,owner:'Dev'},{crm,now:Date.parse(stamp(2).at)}).proposal

// A test double for an owner with atomic access to the entire task namespace.
// One synchronous section checks both layouts and inserts only when absent.
// This does not demonstrate that a host can provide this operation.
function owner(stored,current) {
  const files={'manifest.json':manifest(stored)}
  const pull=()=>JSON.parse(JSON.stringify(files))
  const model=()=>crm.readVault(pull())
  const put=([f])=>{files[f.path]=f.text}
  const id='org-task0001'
  put(crm.taskFile(model(),{id,title:'Original',owner:'Dev',...stamp(0)}))
  put(crm.deleteRecordFiles(model(),'task',id,stamp(1)))
  files['manifest.json']=manifest(current)
  function attempt({path,after}){
    const v=model()
    if(v.board_paths.tasks.has(after.id)||Object.hasOwn(files,path))return 'conflict'
    if(path!==crm.taskPath(v,after.id)||crm.checkTask(v,after).length)return 'stale'
    files[path]=JSON.stringify(after)
    return 'check copy'
  }
  const restore=()=>put(crm.restoreRecordFiles(model(),'task',id,stamp(3)))
  return {attempt,pull,model,restore}
}
for(const stored of ['crm','board'])for(const current of ['crm','board']){
  for(const first of [0,1])test(stored+' to '+current+', first accepted '+first,async()=>{
    const repo=owner(stored,current)
    const original=stored+'/tasks/org-task0001.json'
    const before=repo.pull()[original]
    const pair=['First','Second'].map(title=>draft(repo.model(),title))
    assert.equal(pair[0].path,pair[1].path)
    const win=pair[first],lose=pair[1-first]
    const results=await Promise.all([win,lose].map(p=>Promise.resolve().then(()=>repo.attempt(p))))
    assert.deepEqual(results,['check copy','conflict'])
    assert.deepEqual(JSON.parse(repo.pull()[win.path]),win.after)
    assert.equal(repo.attempt(win),'conflict')
    assert.equal(repo.model().tasks.length,1)
    // Simulate a new proposal and a separate owner decision after fresh input.
    const revised=draft(repo.model(),lose.after.title)
    assert.equal(revised.path,current+'/tasks/org-task0003.json')
    assert.equal(Object.hasOwn(repo.pull(),revised.path),false)
    assert.equal(repo.attempt(revised),'check copy')
    const copy=repo.pull()
    assert.deepEqual(JSON.parse(copy[win.path]),win.after)
    assert.deepEqual(JSON.parse(copy[revised.path]),revised.after)
    assert.equal(copy[original],before)
    repo.restore()
    const restored=repo.model()
    assert.equal(restored.tasks.length,3)
    assert.deepEqual(restored.tasks.map(t=>t.title).sort(),['First','Original','Second'])
    assert.deepEqual(restored.tasks.find(t=>t.title==='Original').history.slice(-2).map(h=>h.change),['deleted','restored'])
  })
}
test('An alternate layout cannot bypass an existing logical ID',()=>{
  const repo=owner('crm','board')
  const proposal=draft(repo.model(),'New')
  const stale={...proposal,path:'crm/tasks/org-task0002.json'}
  assert.equal(repo.attempt(stale),'stale')
  assert.equal(repo.attempt(proposal),'check copy')
  assert.equal(repo.attempt(stale),'conflict')
  assert.equal(repo.model().tasks.length,1)
})
test('Suggestions are isolated by read and failed drafts consume no ID',()=>{
  const suggest=localSuggestions()
  const v={}
  assert.equal(suggest(v,()=>({error:'Invalid'})).error,'Invalid')
  const create=ids=>({proposal:{kind:'task',after:{id:'id'+[...ids].length}}})
  assert.equal(suggest(v,create).proposal.after.id,'id0')
  assert.equal(suggest(v,create).proposal.after.id,'id1')
  assert.equal(suggest({},create).proposal.after.id,'id0')
  assert.deepEqual(v,{})
})
