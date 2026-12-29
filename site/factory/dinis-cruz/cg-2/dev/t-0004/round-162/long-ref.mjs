import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {captureTask,previewCaptured} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'

const id='alpha001'
for(const root of ['crm','board']){
  const {files,path,other,list}=copy(root)
  const record=JSON.parse(files[path])
  record.refs=Array.from({length:24},(_,i)=>'https://example.org/review/'+(i+1))
  record.refs[11]+='/'+ 'long-reference-segment-'.repeat(84)
  files[path]=JSON.stringify(record,null,2)+'\n'
  files['manifest.json']=JSON.stringify(root==='board'?{layout:crm.BOARD_LAYOUT}:{})
  const disk=p=>root+'-copy/'+p
  for(const [p,text] of Object.entries(files)){
    mkdirSync(dirname(disk(p)),{recursive:true})
    writeFileSync(disk(p),text,{flag:'wx'})
  }
  function reopen(){
    const current=Object.fromEntries(Object.keys(files).map(p=>[p,readFileSync(disk(p),'utf8')]))
    assert.equal(current[other],files[other])
    const model=crm.readVault(current,{vault_id:id})
    assert.equal(model.tasks.length,2)
    const task=model.tasks.find(t=>t.id===record.id)
    assert.equal(task.next_step,record.next_step)
    assert.equal(task.owner,record.owner)
    assert.deepEqual(task.refs,JSON.parse(current[path]).refs)
    return {files:current,list}
  }
  const original=reopen()
  const base=captureTask(crm,id,original,path)
  const request={title:'Confirm the two dates',by:'Design',at:'2026-12-22T09:00:00Z'}
  const {text}=previewCaptured(crm,id,original,base,request)
  assert.deepEqual(JSON.parse(text).refs,record.refs)
  const download=JSON.stringify({...base,text},null,2)+'\n'
  assert.equal(checkDownload(crm,id,reopen(),download),'same base')
  writeFileSync(disk(path),text)
  const applied=reopen()
  assert.equal(checkDownload(crm,id,applied,download),'same text')
  const nextBase=captureTask(crm,id,applied,path)
  const nextRequest={...request,title:'Choose a date',at:'2026-12-22T09:01:00Z'}
  const next=previewCaptured(crm,id,applied,nextBase,nextRequest)
  const followUp=JSON.stringify({...nextBase,text:next.text},null,2)+'\n'
  assert.equal(checkDownload(crm,id,reopen(),followUp),'same base')
  // Change just the last character, leaving revision labels and length alone.
  const edited=JSON.parse(text)
  edited.refs[11]=edited.refs[11].slice(0,-1)+'x'
  const changed=JSON.stringify(edited,null,2)+'\n'
  assert.equal(changed.length,text.length)
  assert.equal([...changed].filter((ch,i)=>text[i]!==ch).length,1)
  writeFileSync(disk(path),changed)
  for(let i=0;i<2;i++){
    const fresh=reopen()
    assert.equal(checkDownload(crm,id,fresh,download),'source changed')
    assert.equal(checkDownload(crm,id,fresh,followUp),'source changed')
    assert.throws(()=>previewCaptured(crm,id,fresh,nextBase,nextRequest),/Stale task snapshot/)
  }
  console.log('PASS',root,'one changed character at the end of reference 12, two disk reads')
}
