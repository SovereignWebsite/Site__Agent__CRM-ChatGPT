// Synthetic measurements exercise the pinned handlers, without a layout engine.
import {open} from './host.mjs'
import {study} from './watch.mjs'
import assert from 'node:assert/strict'

const counts={current:0,watch:0}
let n=0
for(const build of ['candidate','combined','compat'])
for(const surface of ['standalone','linked'])
for(const width of [320,390,1366])
for(const route of ['direct','review'])
for(const fit of [true,false])
for(const [variant,transform] of [['current',s=>s],['watch',study]]){
  const a=await open(transform,build,surface,['a','Check availability','c','Late'],width,900)
  for(const i of [2,1,0])await a.finish(i)
  const copies=a.all('.ask-copy')
  const copy=copies[1]
  const strings=copies.map(c=>c.textContent)
  assert.equal(strings.length,3)
  assert.equal(strings[1].split('\n').length,19)
  assert.equal(JSON.parse(strings[1].slice(strings[1].indexOf('\n'))).next_step,'Check availability')
  if(route==='review'){
    a.close(width===390?'close':'escape')
    await a.finish(3,width===390)
    await a.show()
    a.checkNotice(true)
  }
  const before=a.snapshot()
  const total=400 // held constant at the same width
  const size=h=>Math.min(total,fit?Infinity:240,h-16)
  let box=size(900),top=0
  const max=()=>total-box
  Object.defineProperties(copy,{
    clientHeight:{get:()=>box},clientWidth:{get:()=>Math.min(width,420)-50},
    scrollHeight:{get:()=>total},scrollTop:{get:()=>top,set:v=>{top=Math.min(max(),Math.max(0,v))}}
  })
  const choice=a.all('.ask-copy-choices button:not(.ask-full-steps)')[1]
  if(route==='direct')copy.focus()
  else {choice.focus();choice.click()}
  assert.ok(a.active()===copy)
  assert.equal(a.count(),route==='direct'?1:2)
  const queued=a.capture()
  function resize(h){
    const old=box
    box=size(h)
    top=Math.min(max(),top)
    const last=a.resize(h,copy,old!==box)
    assert.equal(a.active(),copy)
    assert.deepEqual(a.snapshot(),before)
    assert.ok(copies.every((c,i)=>c.textContent===strings[i]))
    if(last)assert.ok(last[0]===copy && last[1]==='nearest')
    return !!last
  }
  // Deliver the initial observation. A panel-only change can occur next.
  a.resize(900,copy,true)
  assert.equal(max()===0,fit)
  const panelOnly=resize(540)
  if(route==='direct'&&panelOnly)counts[variant]++
  assert.equal(panelOnly,route==='review'||variant==='watch')
  if(fit){
    resize(416)
    assert.equal(max(),0)
    resize(415)
    assert.equal(max(),1)
    assert.equal(top,0)
    resize(414)
    assert.equal(max(),2)
    assert.equal(top,0)
  }else{
    // The default cap stays at 240 as the drawer shrinks from 480 to 300.
    resize(480)
    assert.equal(resize(300),route==='review'||variant==='watch')
  }
  resize(256)
  assert.equal(top,0)
  assert.ok(max()>1)
  copy.scrollTop=max() // simulated End
  assert.ok(resize(200))
  assert.equal(top,max())
  copy.scrollTop=0 // simulated Home
  resize(900)
  resize(200)
  assert.equal(top,0)
  resize(900)
  if(fit)assert.equal(max(),0)
  resize(240)
  copy.scrollTop=max()-12
  const reading=top
  resize(200)
  assert.equal(top,reading)
  const [back]=a.all('.ask-back-to-drafts')
  if(route==='review'){
    back.focus()
    assert.equal(a.count(),1)
    back.click()
    assert.ok(a.active()===choice)
  }else{
    a.close('escape')
    await a.finish(3)
    assert.ok(a.active()!==copy)
  }
  await a.refresh(width===390?'one':'changed')
  assert.equal(a.count(),0)
  const focus=a.active()
  box=120
  for(const callback of queued)callback()
  back?.click()
  choice?.click()
  assert.equal(top,reading)
  assert.ok(a.active()===focus)
  assert.equal(a.all('.ask-copy,.ask-back-to-drafts,.ask-step-detail').length,0)
  if(width===390){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  n++
}
assert.deepEqual(counts,{current:0,watch:36})
console.log(n,'simulated sequences passed. Direct scroll requests for the first panel-only change',counts)
