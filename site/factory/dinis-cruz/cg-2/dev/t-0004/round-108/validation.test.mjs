import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {beginTitleReview,UnchangedTitle} from './title-preview.mjs'
import {copy} from './copies.mjs'

for (const root of ['crm','board']) {
  function setup() {
    const original=copy(root)
    const {path,other,request:{by,at}}=original
    const read=new AbortController()
    const state={...original,id:'alpha001',signal:read.signal}
    const start=()=>beginTitleReview(crm,()=>state,path)
    const title=JSON.parse(state.files[path]).title
    return {path,other,state,start,read,same:{title:' '+title+' ',by,at}}
  }

  test(root+' unchanged title can be corrected on the same read',()=>{
    const {state,start,path,same}=setup()
    const before=state.files[path]
    const review=start()
    assert.throws(()=>review.preview(same),UnchangedTitle)
    assert.equal(state.files[path],before)
    for(const title of ['Offer  two pilot dates','offer two pilot dates']){
      const after=JSON.parse(review.preview({...same,title}).text)
      assert.equal(after.title,title)
      assert.equal(after.history.length,JSON.parse(before).history.length+1)
    }
    assert.equal(state.files[path],before)
  })

  test(root+' existing title may also contain outer whitespace',()=>{
    const {state,start,path,same}=setup()
    const record=JSON.parse(state.files[path])
    record.title='  '+record.title+'  '
    state.files[path]=JSON.stringify(record)
    assert.throws(()=>start().preview(same),UnchangedTitle)
  })

  test(root+' unchanged text does not hide an owner error',()=>{
    const {start,same}=setup()
    assert.throws(()=>start().preview({...same,by:'Dev'}),/Active owner required/)
  })

  for(const [reason,invalidate] of [
    ['refresh',x=>x.read.abort()],
    ['replacement vault',x=>{x.state.id='bravo002'}],
    ['revised evidence',x=>{x.state.files[x.path]=x.state.files[x.path].replace('r2','r3')}],
    ['missing sibling',x=>{delete x.state.files[x.other]}]
  ]) test(root+' '+reason+' takes priority over validation',()=>{
    const x=setup()
    const review=x.start()
    assert.throws(()=>review.preview(x.same),UnchangedTitle)
    invalidate(x)
    assert.throws(()=>review.preview(x.same),/expired|Incomplete task read/)
    assert.throws(()=>review.preview({...x.same,title:'Changed'}),/expired/)
  })
}
