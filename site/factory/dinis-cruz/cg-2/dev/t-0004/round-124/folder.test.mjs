import assert from 'node:assert/strict'
import test from 'node:test'
import * as crm from './dev/crm/model/crm.mjs'
import {moveCases} from './move-cases.mjs'
import {captureTask,previewCaptured} from './title-preview.mjs'
import {namesOtherFolder,checkDownload} from './check-download.mjs'

const encode=d=>JSON.stringify(d,null,2)+'\n'
for(const root of ['crm','board']){
  const {start,moved,revised,path,destination}=await moveCases(root)
  const id=start.id
  const base=captureTask(crm,id,start,path)
  const draft={...previewCaptured(crm,id,start,base,{
    title:'Confirm Friday',by:'Design',at:'2026-12-22T09:00:00Z'
  }),baseText:base.baseText}
  const json=encode(draft)
  const other=(text,ref=draft.ref)=>namesOtherFolder(text,ref,destination)
  test(root+' unchanged task bytes cannot authorise a new folder',()=>{
    assert.equal(start.files[path],moved.files[destination])
    assert.equal(namesOtherFolder(json,draft.ref,path),false)
    assert.equal(checkDownload(crm,id,start,json),'same base')
    assert.equal(other(json),true)
    for(const s of [moved,revised]) assert.throws(()=>checkDownload(crm,id,s,json),/original path/)
  })
  test(root+' a different source, task or unsupported path gets no folder hint',()=>{
    assert.equal(other(json,draft.ref.replace(id,'bravo002')),false)
    assert.equal(other(json,draft.ref.replace('0042','0043')),false)
    for(const bad of ['../'+path,path+'/extra.json',path.replace('0042','0043'),'file.json'])
      assert.equal(other(encode({...draft,path:bad})),false)
    for(const key of ['text','baseText']){
      const mismatched=JSON.stringify({...JSON.parse(draft[key]),id:'t-0043'})
      assert.equal(other(encode({...draft,[key]:mismatched})),false)
    }
  })
  test(root+' malformed or extended envelopes retain the generic refusal',()=>{
    for(const value of ['{',json.trim(),encode({...draft,extra:true}),encode({...draft,text:null}),
        encode({...draft,baseText:'not JSON'})]) assert.throws(()=>other(value))
  })
  test(root+' a fresh destination draft becomes stale after an evidence change',()=>{
    const capture=captureTask(crm,id,moved,destination)
    const fresh=encode({...previewCaptured(crm,id,moved,capture,{
      title:'Confirm Monday',by:'Design',at:'2026-12-22T09:00:00Z'
    }),baseText:capture.baseText})
    assert.equal(other(fresh),false)
    assert.equal(checkDownload(crm,id,moved,fresh),'same base')
    assert.equal(checkDownload(crm,id,revised,fresh),'source changed')
  })
}
