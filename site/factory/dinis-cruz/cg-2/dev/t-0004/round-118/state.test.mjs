import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {captureTask,previewCaptured} from './title-preview.mjs'
import {readbackState} from './readback-state.mjs'

for(const root of ['crm','board']){
  const id='alpha001'
  const original={...copy(root),id}
  const {path,other,request}=original
  const capture=captureTask(crm,id,original,path)
  const draft=previewCaptured(crm,id,original,capture,request)
  const bytes=JSON.stringify({...draft,baseText:capture.baseText},null,2)+'\n'
  const applied={...original,files:{...original.files,[path]:draft.text}}
  const state=(working,head,json=bytes)=>readbackState(crm,working,head,json)
  const revise=(s,key,revision)=>({...s,files:{...s.files,[key]:s.files[key].replace('r2',revision)}})

  test(root+' local edits in either direction remain distinct from committed text',()=>{
    assert.deepEqual(state(applied,original),{local:'same text',head:'same base',state:'copies differ'})
    assert.deepEqual(state(original,applied),{local:'same base',head:'same text',state:'copies differ'})
    assert.equal(state(applied,applied).state,'same text')
    assert.equal(state(original,original).state,'same base')
  })
  test(root+' equal stale labels cannot hide different evidence',()=>{
    const a=revise(applied,path,'r3'),b=revise(applied,path,'r4')
    assert.deepEqual(state(a,b),{local:'source changed',head:'source changed',state:'copies differ'})
    assert.equal(state(a,a).state,'source changed')
  })
  test(root+' a different valid sibling does not change the target verdict',()=>{
    assert.equal(state(revise(applied,other,'r3'),applied).state,'same text')
  })
  test(root+' incomplete snapshots fail independently',()=>{
    for(const s of [null,{...original,list:null},{...original,files:{[path]:capture.baseText}},
                    {...original,list:[path,path,other]}]){
      assert.deepEqual(state(s,original),{state:'unavailable'})
      assert.deepEqual(state(original,s),{state:'unavailable'})
    }
  })
  test(root+' wrong or unknown source is unavailable even with the same bytes',()=>{
    const different={...applied,id:'other002'}
    assert.equal(state(different,applied).state,'unavailable')
    assert.equal(state(different,different).state,'unavailable')
    assert.equal(state({...applied,id:null},applied).state,'unavailable')
  })
  test(root+' invalid download cannot yield a match',()=>{
    assert.equal(state(applied,applied,'{}').state,'unavailable')
    assert.equal(state(original,original,bytes.replace('Select two','Remove two')).state,'unavailable')
    assert.deepEqual(original,{...copy(root),id})
  })
}
