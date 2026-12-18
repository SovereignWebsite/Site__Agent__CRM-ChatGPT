import {open} from './host.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

// Replay the independent 480px measurements. This is a necessary space
// condition for a fully visible outline, not a layout engine.
const raw=readFileSync('revised.txt','utf8')
assert.ok(createHash('sha256').update(raw).digest('hex').startsWith('99872a14d8c231d5'))
const lines=raw.split('\n').filter(s=>/^revised (320|390) copy \w+ phone /.test(s))
assert.equal(lines.length,6)
for(const line of lines){
  const [top,bottom]=JSON.parse(line.match(/\[.*\]/)[0])
  assert.equal(480-top-bottom,240)
}
const heights=[480,320,256,249,240,200,320,480]
for(const h of heights){
  const cap=Math.min(240,h-12-24)
  assert.ok(cap+16<=h)
  console.log('drawer',h,'original outline space left',h-240-10,'study cap',cap)
}
let count=0
const steps=['Review '+'W'.repeat(600)+' [hidden]','Check availability','Review '+'W'.repeat(1100)+' [hidden]','Late']
for(const build of ['candidate','combined','compat'])
for(const surface of ['standalone','linked'])
for(const width of [320,390])
for(const mode of ['compact','expanded','shortened'])
for(const index of [0,2])
for(const exit of ['escape','close']){
  const a=await open(build,surface,steps,width,480)
  for(const i of [2,1,0])await a.finish(i)
  const copies=a.all('.ask-copy'), strings=copies.map(c=>c.textContent)
  a.close(exit)
  await a.finish(3,exit==='close')
  await a.show()
  const [group]=a.all('.ask-copy-choices details')
  const [toggle]=a.all('.ask-full-steps')
  group.open=true
  if(mode!=='compact')toggle.click()
  if(mode==='shortened')toggle.click()
  const button=a.all('.ask-copy-choices button:not(.ask-full-steps)')[2-index]
  const copy=copies[index]
  const before=a.snapshot()
  const callback=a.capture()
  button.focus()
  button.click()
  assert.equal(a.active(),copy)
  assert.equal(JSON.parse(strings[index].slice(strings[index].indexOf('\n'))).next_step,steps[index])
  const [back]=a.all('.ask-back-to-drafts')
  // Synthetic marker only. This detects explicit writes to scrollTop.
  copy.scrollTop=91
  for(const target of [copy,back]){
    if(target===back)back.focus()
    for(const h of heights){
      a.resize(h)
      assert.equal(a.active(),target)
      assert.ok(a.last()?.[0]===target && a.last()[1]==='nearest')
      assert.equal(copy.scrollTop,91)
      assert.ok(copies.every((c,i)=>c.textContent===strings[i]))
      assert.deepEqual(a.snapshot(),before)
    }
  }
  group.open=false
  back.click()
  assert.ok(a.active()===button && (index!==0||group.open))
  await a.refresh(exit==='close'?'one':'changed')
  assert.ok(!a.observing())
  assert.equal(a.all('.ask-back-to-drafts,.ask-copy,.ask-step-detail').length,0)
  const focus=a.active()
  a.resize(240)
  callback()
  button.click()
  back.click()
  assert.ok(a.active()===focus && a.last()===null)
  if(exit==='close'){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  count++
}
console.log(count,'simulated height sequences passed')
