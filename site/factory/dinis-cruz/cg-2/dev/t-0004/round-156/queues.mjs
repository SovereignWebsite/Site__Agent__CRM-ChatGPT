// Run from the parent of a disposable round142 directory.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
async function pinned(file,hash){
  const p=resolve('round142/dev',file)
  assert.equal(execFileSync('git',['hash-object',p],{encoding:'utf8'}).trim(),hash)
  return import(pathToFileURL(p).href)
}
const crm=await pinned('dev/crm/model/crm.mjs','332199ebbcefb87281fdbbe1d8cc8671e5fc0f6d')
const {captureTask,previewCaptured}=await pinned('title-preview.mjs','7cc735d4838aa416586c75c2ca12a593b6cf86ee')
const {checkDownload}=await pinned('check-download.mjs','1911adc89a6256fe0e44c88ebeeb88dc67a36003')
const id='alpha001'
for(const root of ['crm','board']){
  const files={'manifest.json':JSON.stringify(root==='board'?{layout:crm.BOARD_LAYOUT}:{})}
  // The existing download checker exercises the synthetic Design owner.
  const input={id:'t-0042',title:'Offer two pilot dates',owner:'Design',stage:'working',
    next_step:'Check the revised dates',at:'2026-12-16T09:00:00Z'}
  const people=['p01','p02']
  for(const id of people) files['people/'+id+'.json']=JSON.stringify({schema:'crm.person/1',id,name:'Design'})
  const path=root+'/tasks/t-0042.json'
  const read=files=>crm.readVault(files,{vault_id:id})
  const snapshot=(owner_id,edition)=>{
    const [task]=crm.taskFile(read(files),{...input,owner_id,done_when:{kind:'mark_done'},
      refs:['https://example.org/minutes?edition='+edition]})
    assert.equal(task.path,path)
    const current={...files,[path]:task.text}
    const vault=read(current)
    assert.equal(vault.tasks[0].owner,'Design')
    for(const person of people){
      const {items,refused}=crm.nextForYou(vault,person)
      assert.deepEqual(refused,[])
      assert.deepEqual(items.map(t=>t.id),person===owner_id?[input.id]:[])
    }
    return {list:Object.keys(current),files:current}
  }
  const edit={title:'Review dates',by:'Design',at:'2026-12-22T09:00:00Z'}
  for(const [from,to] of [[undefined,'p01'],['p01','p02'],['p02',undefined]]){
    const original=snapshot(from,1)
    const base=captureTask(crm,id,original,path)
    const draft=previewCaptured(crm,id,original,base,edit)
    assert.equal(JSON.parse(draft.text).owner_id,from)
    const download=JSON.stringify({...base,text:draft.text},null,2)+'\n'
    const compare=fresh=>checkDownload(crm,id,fresh,download)
    assert.equal(compare(original),'same base')
    for(const edition of [1,2]){
      const fresh=snapshot(to,edition)
      assert.equal(compare(fresh),'source changed')
      assert.equal(compare(snapshot(to,edition)),'source changed')
      assert.throws(()=>previewCaptured(crm,id,fresh,base,edit),/Stale task snapshot/)
      assert.equal(compare(snapshot(from,1)),'same base')
    }
  }
  console.log('PASS',root,'six assignment transitions, personal queues and stale drafts')
}
