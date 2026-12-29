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
  function snapshot(owner_id,tagged,edition){
    const [task]=crm.taskFile(read(files),{...input,owner_id,tagged,done_when:{kind:'mark_done'},
      refs:['https://example.org/minutes?edition='+edition]})
    assert.equal(task.path,path)
    const current={...files,[path]:task.text}
    const vault=read(current)
    const [row]=crm.taskBoard(vault,0)
    assert.equal(row.owner,'Design')
    assert.equal(row.owner_id,owner_id)
    assert.deepEqual(row.tagged??[],tagged)
    const queues=people.map(person=>{
      const {items,refused}=crm.nextForYou(vault,person)
      assert.deepEqual(refused,[])
      assert.deepEqual(items.map(t=>t.id),person===owner_id || tagged.includes(person)?[input.id]:[])
      return items
    })
    return {queues,data:{list:Object.keys(current),files:current}}
  }
  const edit={title:'Review dates',by:'Design',at:'2026-12-22T09:00:00Z'}
  // One person owns the task and the other is tagged.
  const initial=snapshot('p01',['p02'],1)
  const base=captureTask(crm,id,initial.data,path)
  const draft=previewCaptured(crm,id,initial.data,base,edit)
  const download=JSON.stringify({...base,text:draft.text},null,2)+'\n'
  const compare=data=>checkDownload(crm,id,data,download)
  assert.equal(compare(initial.data),'same base')
  assert.equal(JSON.parse(draft.text).owner_id,'p01')
  assert.deepEqual(JSON.parse(draft.text).tagged,['p02'])
  let unchanged=0
  for(const [owner,tags] of [
    ['p02',['p01']],    // swap roles
    [undefined,people], // only tags
    ['p01',people],     // add a redundant tag
    ['p02',[]],         // only the new owner sees it
    [undefined,[]]      // neither sees it
  ]){
    for(const edition of [1,2]){
      const fresh=snapshot(owner,tags,edition)
      if(tags.length){
        assert.deepEqual(fresh.queues,initial.queues)
        unchanged++
      }else assert.notDeepEqual(fresh.queues,initial.queues)
      assert.equal(compare(fresh.data),'source changed')
      assert.equal(compare(snapshot(owner,tags,edition).data),'source changed')
      assert.throws(()=>previewCaptured(crm,id,fresh.data,base,edit),/Stale task snapshot/)
    }
  }
  assert.equal(unchanged,6)
  assert.equal(compare(snapshot('p01',['p02'],1).data),'same base')
  console.log('PASS',root,'10 stale proposals, six with identical personal queues')
}
