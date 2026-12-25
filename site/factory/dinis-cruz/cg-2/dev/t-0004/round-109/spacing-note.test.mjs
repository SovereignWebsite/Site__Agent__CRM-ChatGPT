import assert from 'node:assert/strict'
import test from 'node:test'
import {spacingNote} from './spacing-note.mjs'
import * as crm from './dev/crm/model/crm.mjs'
import {beginTitleReview} from './title-preview.mjs'
import {copy} from './copies.mjs'

test('ignore edge whitespace already handled by the model',()=>{
  assert.equal(spacingNote(' One topic ','One topic'),'')
  assert.equal(spacingNote('','  '),'')
})
test('changed wording anywhere rules out a spacing-only notice',()=>{
  for(const title of ['One  Topic','One  topic added','One','Two  topics'])
    assert.equal(spacingNote('One topic',title),'')
})
test('identify removed spaces without relying on their visual width',()=>{
  assert.equal(spacingNote('One    topic','One topic'),
    'Only spacing changed. After word 1, 4 spaces became 1 space. ')
})
test('distinguish repeated words by position',()=>{
  assert.match(spacingNote('Go go go','Go go  go'),/After word 2, 1 space became 2 spaces/)
})
test('other whitespace is not called an ordinary space',()=>{
  assert.equal(spacingNote('A B','A \tB'),'Only spacing changed. The gap after word 1 changed. ')
  assert.match(spacingNote('A B','A\u00a0\u00a0B'),/2 nonbreaking spaces/)
})
test('count changed gaps even when the total space count stays the same',()=>{
  assert.equal(spacingNote('One  more task','One more  task'),'Only spacing changed. 2 gaps changed. ')
})
for (const root of ['board','crm']) test(root+' preserve exact draft and evidence',()=>{
  const source=copy(root)
  const {path,request:{by,at}}=source
  const snapshot={...source,id:'alpha001',signal:new AbortController().signal}
  const review=beginTitleReview(crm,()=>snapshot,path)
  const before=JSON.parse(source.files[path])
  const title='Offer  two pilot dates'
  const draft=review.preview({title,by,at})
  const after=JSON.parse(draft.text)
  assert.ok(spacingNote(before.title,after.title))
  assert.equal(after.title,title)
  assert.deepEqual(after.x_evidence,before.x_evidence)
  assert.deepEqual(after.history.slice(0,-1),before.history)
  assert.deepEqual(after.history.at(-1).fields,['title'])
  assert.equal(JSON.parse(source.files[path]).title,before.title)
  assert.ok(!draft.text.includes('Only spacing changed'))
})
