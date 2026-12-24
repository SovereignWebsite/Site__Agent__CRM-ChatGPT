import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {captureTask, previewCaptured, beginTitleReview, compareCaptured} from './title-preview.mjs'
import {copy} from './copies.mjs'

function setup(root) {
  const x = copy(root)
  const {title, by, at} = x.request
  const ctrl = new AbortController()
  const snapshot = {id:'alpha001', list:x.list, files:x.files, signal:ctrl.signal}
  return {...x, ctrl, snapshot, edit:{title, by, at},
    start:(current=()=>snapshot)=>beginTitleReview(crm,current,x.path)}
}

for (const root of ['crm','board']) {
  test(root+' late completion after refresh, including identical bytes', async()=>{
    const {start,ctrl,edit,snapshot} = setup(root)
    const review = start()
    const first = review.preview(edit)
    const late = Promise.resolve().then(()=>review.preview(edit))
    ctrl.abort()
    snapshot.signal = new AbortController().signal
    await assert.rejects(late,/expired/)
    assert.throws(()=>review.preview(edit),/expired/)
    assert.deepEqual(start().preview(edit),first)
  })

  test(root+' changed then restored evidence with the same path and timestamp',()=>{
    const {path,files,edit,snapshot,start} = setup(root)
    const base = captureTask(crm,snapshot.id,snapshot,path)
    const review = start()
    const first = review.preview(edit)
    files[path] = files[path].replace('r2','r3')
    assert.throws(()=>review.preview(edit),/expired/)
    assert.equal(JSON.parse(start().preview(edit).text).x_evidence.revision,'r3')
    files[path] = base.baseText
    assert.deepEqual(previewCaptured(crm,snapshot.id,snapshot,base,edit),first)
    assert.throws(()=>review.preview(edit),/expired/)
    assert.deepEqual(start().preview(edit),first)
  })

  test(root+' an observed loss of source or a different signal ends the review',()=>{
    const {snapshot,start,edit} = setup(root)
    for(const transient of [null,{...snapshot,id:'bravo002'},
                            {...snapshot,signal:new AbortController().signal},'error']){
      let now = snapshot
      const review = start(()=>{if(now==='error')throw Error('offline'); return now})
      now = transient
      assert.throws(()=>review.preview(edit),/expired/)
      now = snapshot
      assert.throws(()=>review.preview(edit),/expired/)
    }
  })

  test(root+' no usable read, no review',()=>{
    const {snapshot,ctrl,start} = setup(root)
    for(const signal of [null,undefined,{aborted:false}]){
      assert.throws(()=>start(()=>({...snapshot,signal})),/unavailable/)
    }
    ctrl.abort()
    assert.throws(()=>start(),/unavailable/)
  })

  test(root+' rejected input, no implicit rebase and no change to exported shape',()=>{
    const {start,edit,snapshot,request,other} = setup(root)
    const review = start()
    const saved = JSON.stringify(snapshot.files)
    assert.throws(()=>review.preview({...edit,title:' '}),/Title/)
    assert.throws(()=>review.preview(request),/Expected only/)
    assert.throws(()=>review.preview({...edit,path:other}),/Expected only/)
    const draft = review.preview(edit)
    assert.deepEqual(Object.keys(draft).sort(),['path','ref','text'])
    assert.deepEqual(Object.keys(JSON.parse(JSON.stringify(review))).sort(),['path','ref'])
    assert.equal(JSON.stringify(snapshot.files),saved)
    assert.equal(compareCaptured(crm,snapshot.id,snapshot,draft),'different text')
    snapshot.files[draft.path] = draft.text
    assert.equal(compareCaptured(crm,snapshot.id,snapshot,draft),'same text')
    assert.throws(()=>review.preview(edit),/expired/)
  })

  test(root+' sibling read and identity checks still run',()=>{
    const {start,edit,snapshot,other,path} = setup(root)
    const review = start()
    const saved = snapshot.files[other]
    delete snapshot.files[other]
    assert.throws(()=>review.preview(edit),/Incomplete/)
    snapshot.files[other] = saved
    assert.throws(()=>review.preview(edit),/expired/)
    const next = start()
    snapshot.list.push(path)
    assert.throws(()=>next.preview(edit),/Duplicate/)
    snapshot.list.pop()
    assert.throws(()=>next.preview(edit),/expired/)
  })
}
