// Measured fixed-width maxima, simulated changes between them. No layout claims.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {open} from './host.mjs'
import {study} from './return.mjs'
const raw=readFileSync('verify.txt','utf8')
assert.ok(createHash('sha256').update(raw).digest('hex').startsWith('7e773b40a534a8be'))
const maxima={}
for(const m of raw.matchAll(/^candidate (\d+) (direct|review) Export the log 480 .*?'top': ([\d.]+)/gm)){
  maxima[m[1]+'/'+m[2]]=Number(m[3])
}
assert.equal(Object.keys(maxima).length,6)
const gaps=new Map()
let count=0
for(const build of ['candidate','combined','compat'])
for(const surface of ['standalone','linked'])
for(const [variant,transform] of [['current',s=>s],['study',study]])
for(const route of ['direct','review'])
for(const [width,wide] of [[320,390],[320,1366],[390,1366]])
for(const position of ['end','middle','near','manual']){
  const a=await open(transform,build,surface,['One','Check availability','Three','Pending'],width,480)
  for(const i of [2,1,0])await a.finish(i)
  const copies=a.all('.ask-copy'), strings=copies.map(c=>c.textContent)
  assert.equal(strings.length,3)
  const copy=copies[1]
  const json=JSON.parse(strings[1].slice(strings[1].indexOf('\n')))
  assert.ok(json.history.at(-1).by)
  let w=width, top=0, offFocusWrites=0
  const max=()=>maxima[w+'/'+route]
  Object.defineProperties(copy,{
    clientWidth:{get:()=>Math.min(w,420)-50},clientHeight:{get:()=>240},
    scrollHeight:{get:()=>240+max()},scrollTop:{get:()=>top,set:n=>{
      if(a.active()!==copy)offFocusWrites++
      top=Math.min(max(),Math.max(0,n))
    }}
  })
  if(route==='review'){
    a.close(width===390?'close':'escape')
    await a.finish(3,width===390)
    await a.show()
    a.checkNotice(true)
  }
  const before=a.snapshot()
  const choice=a.all('.ask-copy-choices button:not(.ask-full-steps)')[1]
  if(choice){choice.focus();choice.click()}else copy.focus()
  const turn=copy.closest('.ask-agent-turn')
  const buttons=[...turn.querySelectorAll('button')].filter(b=>!b.disabled)
  assert.deepEqual(buttons.map(b=>b.textContent),[
    ...(choice?['Back to drafts']:[]),'Read aloud','Replay','Export the log'])
  copy.scrollTop=position==='middle'?40:max()
  for(const next of [wide,width]){
    const [old]=a.callbacks(copy)
    assert.equal(typeof old,'function')
    for(const b of buttons)b.focus()
    assert.equal(a.callbacks(copy).length,0)
    a.trace()
    w=next
    top=Math.min(top,max()) // browser clamps if wrapping takes fewer lines
    if(next===width && position==='manual')top=56 // reader moved the inner scrollbar
    old()
    assert.equal(a.trace().length,0)
    a.resize(480,copy,true,w)
    const log=a.trace()
    assert.equal(log.length,1)
    assert.ok(log[0][0]===buttons.at(-1)&&log[0][1]==='nearest')
    assert.ok(a.active()===buttons.at(-1))
    for(const b of buttons.slice(0,-1).reverse())b.focus()
    copy.focus()
    assert.equal(a.active(),copy)
    assert.equal(a.callbacks(copy).length,1)
    assert.equal(offFocusWrites,0)
    if(position==='middle')assert.equal(top,40)
    else if(next===wide){
      assert.equal(top,max())
      if(position==='near')copy.scrollTop=max()-12
    }else if(position==='manual')assert.equal(top,56)
    else if(position==='near')assert.equal(top,maxima[wide+'/'+route]-12)
    else{
      const gap=max()-top
      gaps.set(variant+' '+wide+' to '+width,gap)
      assert.equal(gap,variant==='study'?0:max()-maxima[wide+'/'+route])
    }
    assert.deepEqual(a.snapshot(),before)
    assert.ok(copies.every((c,i)=>c.textContent===strings[i]))
  }
  if(choice){
    buttons[0].focus()
    buttons[0].click()
    assert.equal(a.active(),choice)
  }
  // Leave for the action row again, then expire the turn mid-trip.
  copy.focus()
  copy.scrollTop=max()
  const [expired]=a.callbacks(copy)
  buttons.at(-1).focus()
  await a.refresh(width===390?'one':'changed',false)
  if(!choice)await a.finish(3,width===390)
  const focus=a.active()
  a.trace()
  expired()
  choice?.click()
  assert.equal(a.trace().length,0)
  assert.equal(a.active(),focus)
  assert.equal(a.callbacks(copy).length,0)
  assert.equal(a.all('.ask-copy,.ask-back-to-drafts,.ask-copy-choices button').length,0)
  if(width===390){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  count++
}
console.log(count,'simulated round trips passed. Distance from End after narrowing',Object.fromEntries(gaps))
