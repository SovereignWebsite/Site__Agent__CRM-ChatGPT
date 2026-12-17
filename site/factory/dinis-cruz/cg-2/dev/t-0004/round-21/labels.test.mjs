import {draftLabel} from './labels.mjs'
import {unsecret} from './compat/crm/llm/llm.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'

test('identical title and missing next step still have distinct numbers',()=>{
  const label=n=>draftLabel(n,{title:'Review'},unsecret)
  assert.equal(label(1),'Draft 1 · Review')
  assert.notEqual(label(1),label(2))
})
test('redact before clipping and collapse line breaks',()=>{
  const fake='github_'+'pat_'+'A'.repeat(30)
  const text=draftLabel(2,{title:'Choose\n dates '+fake,next_step:'a'.repeat(30)+' '+fake},unsecret)
  assert.equal(text,'Draft 2 · Choose dates [hidden] · Next step · '+'a'.repeat(30)+' [hidden]')
})
test('clipping keeps whole code points and distinct proposal numbers',()=>{
  const task={title:'🟠'.repeat(48),next_step:'✍'.repeat(50)}
  const label=n=>draftLabel(n,task,unsecret)
  assert.equal(label(3),'Draft 3 · '+'🟠'.repeat(41)+'… · Next step · '+'✍'.repeat(47)+'…')
  assert.notEqual(label(3),label(4))
})
