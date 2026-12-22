import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {previewTitle} from './title-preview.mjs'
import {copy} from './copies.mjs'

for(const folder of ['crm','board'])for(const extended of [true,false]){
  for(const n of [0,1])test(folder+' extended='+extended+' task '+n,()=>{
    const input=copy(folder,extended)
    const path=input.list[n], baseText=input.files[path], t=JSON.parse(baseText)
    const req={...input.request,path,baseText,by:t.owner}
    const snapshot=structuredClone(input)
    const [baseline]=crm.editTaskFiles(crm.readVault(input.files),t.id,{title:req.title},req)
    assert.equal(baseline.path,path)
    assert.equal(baseline.record.x_evidence,undefined)
    assert.equal(baseline.record.created_at,req.at)
    const preview=previewTitle(crm,input,req)
    assert.equal(preview.path,path)
    const edited=JSON.parse(preview.text)
    assert.deepEqual(edited,{...t,title:req.title,updated_at:req.at,history:baseline.record.history})
    assert.deepEqual(edited.history.slice(0,-1),t.history||[])
    assert.deepEqual(input,snapshot)
    const reopened=crm.readVault({...input.files,[path]:preview.text})
    assert.equal(crm.taskBoard(reopened,Date.parse(req.at)).find(x=>x.id===t.id).title,req.title)
    assert.throws(()=>previewTitle(crm,{...input,files:{...input.files,[path]:preview.text}},req),/Stale/)
  })
}
test('nested evidence stays outside the model task list',()=>{
  const input=copy()
  const nested='crm/tasks/t-0042/evidence/note.json'
  input.files[nested]='{"source":"kept apart"}'
  input.list.push(nested)
  const result=previewTitle(crm,input,input.request)
  assert.equal(input.files[nested],'{"source":"kept apart"}')
  assert.equal(JSON.parse(result.text).x_evidence.revision,'r2')
})
test('an existing creation time and an additional review survive two edits',()=>{
  const i=copy()
  const t=JSON.parse(i.files[i.path])
  t.created_at='2026-12-10T10:00:00Z'
  i.request.baseText=i.files[i.path]=JSON.stringify(t)
  for(const [title,at] of [['First','2026-12-22T09:00:01Z'],['Second','2026-12-22T09:00:02Z']]){
    const r=previewTitle(crm,i,{...i.request,title,at,baseText:i.files[i.path]})
    i.files[i.path]=r.text
  }
  const out=JSON.parse(i.files[i.path])
  assert.equal(out.created_at,t.created_at)
  assert.equal(out.history.length,3)
  assert.deepEqual(out.history[0],t.history[0])
  assert.deepEqual(out.x_evidence,t.x_evidence)
})
for(const [name,change,reason] of [
  ['listing failed',i=>i.list=null,/Listing/],
  ['empty',i=>i.list=[],/absent/],
  ['one unreadable',i=>delete i.files[i.other],/Incomplete/],
  ['both unreadable',i=>i.files={},/Incomplete/],
  ['unlisted sibling',i=>i.list.pop(),/Unlisted/],
  ['duplicate listing',i=>i.list.push(i.path),/Duplicate/],
  ['two roots',i=>{const p=i.path.replace('crm','board');i.list.push(p);i.files[p]=i.files[i.path]},/Duplicate/],
  ['malformed sibling',i=>i.files[i.other]='{',/Unreadable/],
  ['wrong id',i=>i.files[i.other]=i.files[i.path],/identity/],
  ['stale evidence only',i=>i.files[i.path]=i.files[i.path].replace('r2','r3'),/Stale/],
  ['stale whitespace',i=>i.files[i.path]+=' ',/Stale/],
  ['owner mismatch',i=>i.request.by='Dev',/owner/],
  ['tombstone',i=>i.request.baseText=i.files[i.path]=JSON.stringify({...JSON.parse(i.files[i.path]),deleted:{by:'Design',at:i.request.at}}),/owner/],
  ['old time',i=>i.request.at='2026-12-15T00:00:00Z',/advance/],
  ['same second',i=>i.request.at='2026-12-16T09:00:00.800Z',/advance/],
  ['no change',i=>i.request.title='Offer two pilot dates',/nothing changed/],
  ['blank title',i=>i.request.title=' ',/Title/],
  ['duplicate keys',i=>i.request.baseText=i.files[i.path]=i.files[i.path].replace('{','{"title":"hidden",'),/lossless/],
  ['unsafe integer',i=>i.request.baseText=i.files[i.path]=i.files[i.path].replace('{','{"code":9007199254740993,'),/lossless/],
])test('decline '+name,()=>{
  const i=copy()
  change(i)
  const saved=structuredClone(i)
  assert.throws(()=>previewTitle(crm,i,i.request),reason)
  assert.deepEqual(i,saved)
})
