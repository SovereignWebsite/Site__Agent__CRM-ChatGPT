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
  const first='https://example.org/dates/first'
  const second='https://example.org/dates/second?revision=2'
  const build=refs=>crm.taskFile(crm.readVault(files,{vault_id:id}),{...input,refs})[0]
  const source=build([first,second])
  const path=root+'/tasks/t-0042.json'
  assert.equal(source.path,path)
  const snapshot=task=>({list:[path],files:{...files,[path]:task.text}})
  const original=snapshot(source)
  const base=captureTask(crm,id,original,path)
  const change={title:'Review dates',by:'Design',at:'2026-12-22T09:00:00Z'}
  const draft=previewCaptured(crm,id,original,base,change)
  assert.deepEqual(JSON.parse(draft.text).refs,[first,second])
  const download=JSON.stringify({...base,text:draft.text},null,2)+'\n'
  const compare=data=>checkDownload(crm,id,data,download)
  assert.equal(compare(original),'same base')
  assert.equal(compare(snapshot(draft)),'same text')
  for(const refs of [[first,second.replace('=2','=3')],[second,first],[first],[first,second,'https://example.org/third']]){
    const fresh=build(refs)
    assert.deepEqual(fresh.record,{...source.record,refs})
    assert.equal(compare(snapshot(fresh)),'source changed')
    assert.throws(()=>previewCaptured(crm,id,snapshot(fresh),base,change),/Stale task snapshot/)
  }
  console.log('PASS',root,'original, proposed, query-only change, reorder, removal and addition')
}
