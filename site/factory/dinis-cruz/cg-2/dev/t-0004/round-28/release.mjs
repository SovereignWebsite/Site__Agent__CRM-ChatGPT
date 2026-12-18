// Run only with the local pinned viewer builds prepared by prepare.mjs.
import assert from 'node:assert/strict'
import {open} from './host.mjs'
import {study} from './actions.mjs'
let cases=0
const requests={current:0,study:0,back:0}
for(const build of ['candidate','combined','compat'])
for(const surface of ['standalone','linked'])
for(const [variant,transform] of [['current',s=>s],['study',study]])
for(const route of ['direct','review'])
for(const kind of ['Read aloud','Replay','Export the log',...(route==='review'?['Back to drafts']:[])])
for(const partial of [false,true]){
  const width=partial?390:320
  const a=await open(transform,build,surface,['One','Check availability','Three','Pending'],width,480)
  for(const i of [2,1,0])await a.finish(i)
  const copies=a.all('.ask-copy')
  const strings=copies.map(c=>c.textContent)
  assert.equal(strings.length,3)
  const copy=copies[1]
  let height=240, top=124
  Object.defineProperties(copy,{
    clientWidth:{get:()=>width-50},clientHeight:{get:()=>height},
    scrollHeight:{get:()=>364},scrollTop:{get:()=>top,set:value=>{top=Math.min(value,364-height)}}
  })
  if(route==='review'){
    a.close(partial?'close':'escape')
    await a.finish(3,partial)
    await a.show()
    a.checkNotice(true)
  }
  const before=a.snapshot()
  const choice=a.all('.ask-copy-choices button:not(.ask-full-steps)')[1]
  if(route==='review'){choice.focus();choice.click()}
  else copy.focus()
  assert.ok(a.active()===copy)
  const [queued]=a.callbacks(copy)
  assert.equal(typeof queued,'function')
  const turn=copy.closest('.ask-agent-turn')
  const action=[...turn.querySelectorAll('button')].find(el=>el.textContent===kind)
  assert.ok(action,kind)
  a.trace()
  action.focus() // Only focus. No speech, replay, export or message.
  assert.equal(a.callbacks(copy).length,0)
  assert.equal(a.trace().length,0)
  const back=kind==='Back to drafts'
  const expected=back||variant==='study'
  for(const h of [300,200]){
    height=Math.min(240,h-16)
    queued() // deliberately deliver the previous copy callback after blur
    assert.ok(a.active()===action)
    assert.equal(a.trace().length,0)
    a.resize(h,copy,h===200)
    const events=a.trace()
    assert.equal(events.length,expected?1:0)
    assert.ok(events.every(([el,mode])=>el===action&&mode==='nearest'))
    if(h===300&&events.length)requests[back?'back':variant]++
    assert.equal(top,124)
    assert.ok(a.active()===action)
    assert.ok(copies.every((c,i)=>c.textContent===strings[i]))
    assert.deepEqual(a.snapshot(),before)
  }
  // Move away and refocus the same control. The first watcher must stay dead.
  const retired=a.capture()
  copy.focus()
  assert.equal(a.callbacks(copy).length,1)
  action.focus()
  assert.equal(a.callbacks(copy).length,0)
  a.trace()
  for(const cb of retired)cb()
  // The shared review observer is intentionally alive for Back.
  const after=a.trace()
  assert.equal(after.length,back?1:0)
  assert.ok(after.every(([el])=>el===action))
  const stale=a.capture()
  // Abort with no preceding blur to check cleanup independent of keyboard navigation.
  await a.refresh(partial?'one':'changed',false)
  if(route==='direct')await a.finish(3,partial)
  assert.equal(a.count(),0)
  assert.equal(a.all('.ask-copy,.ask-step-detail,.ask-back-to-drafts,.ask-copy-choices button').length,0)
  const focus=a.active()
  a.trace()
  for(const cb of [queued,...stale])cb()
  choice?.click()
  assert.equal(a.trace().length,0)
  assert.ok(a.active()===focus)
  if(partial){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  cases++
}
assert.deepEqual(requests,{current:0,study:72,back:24})
console.log(cases,'blur and expiry simulations passed. Scroll requests at 300 px',requests)
