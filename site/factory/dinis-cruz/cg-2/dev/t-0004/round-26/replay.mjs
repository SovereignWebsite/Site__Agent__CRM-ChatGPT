// Exercise the real viewer handlers with modelled scrolling. Heights and
// middle offsets come from Design's independent Chromium run.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {open} from './run-host.mjs'
import {study,endTracker} from './anchor.mjs'

const traces=new Map()
for(const [file,sha] of [['adapted.txt','ccd3fd0387f50f7d'],['zoom.txt','8f687526a67d395b']]){
  const raw=readFileSync(file,'utf8')
  assert.ok(createHash('sha256').update(raw).digest('hex').startsWith(sha))
  for(const line of raw.trim().split('\n')){
    const [,width,mode,draft,h,zoom]=line.split(' ')
    const key=[width,mode,draft,zoom].join('/')
    const trial=traces.get(key)||[]
    const number=k=>Number(line.split("'"+k+"': ")[1].split(',')[0])
    trial.push({h:+h,box:Math.round(number('h')/zoom),middle:number('top')})
    traces.set(key,trial)
  }
}
assert.equal(traces.size,24)
for(const trace of traces.values())assert.deepEqual(trace.map(x=>x.h),[480,320,256,249,240,200,320,480])
// A resize must not drag unrelated readers to the bottom.
for(const condition of ['start','near','fits','width','total','other','leave','reopen','fraction']){
  const el={clientWidth:280,clientHeight:240,scrollHeight:condition==='fits'?240:940,scrollTop:700}
  const track=endTracker()
  track(el,true)
  if(condition==='width')el.clientWidth++
  if(condition==='total')el.scrollHeight++
  if(condition==='leave')track(null)
  el.clientHeight=164
  el.scrollTop=({start:0,near:698,fits:0,fraction:699.5})[condition]??700
  const current=condition==='other'?{...el}:el
  const before=current.scrollTop
  track(current,condition==='reopen')
  assert.equal(current.scrollTop,condition==='fraction'?940:before)
}
const steps=['Review '+'W'.repeat(600)+' [hidden]','Check availability','Review '+'W'.repeat(1100)+' [hidden]','Late']
let cases=0
const totals={}
for(const [key,trace] of traces){
  const [width,mode,draft,zoom]=key.split('/')
  for(const surface of ['standalone','linked'])
  for(const [variant,transform] of [['current',s=>s],['study',study]]){
    const a=await open(transform,'compat',surface,steps,+width,480)
    for(const i of [2,1,0])await a.finish(i)
    const copies=a.all('.ask-copy'),texts=copies.map(c=>c.textContent)
    a.close(width==='390'?'close':'escape')
    await a.finish(3,width==='390')
    await a.show()
    const [group]=a.all('.ask-copy-choices details')
    const [expand]=a.all('.ask-full-steps')
    const choice=a.all('.ask-copy-choices button:not(.ask-full-steps)')[3-draft]
    group.open=true
    if(mode!=='compact')expand.click()
    if(mode==='shortened')expand.click()
    const copy=copies[draft-1]
    const payload=JSON.parse(copy.textContent.slice(copy.textContent.indexOf('\n')))
    assert.equal(Object.keys(payload.history.at(-1)).at(-1),'by')
    assert.equal(payload.next_step,steps[draft-1])
    let top=0,box=trace[0].box
    const total=1200 // Long constant content. No wrapping changes at fixed width.
    const max=()=>total-box
    Object.defineProperties(copy,{
      clientHeight:{get:()=>box},clientWidth:{get:()=>Math.min(+width/zoom,420)-48},
      scrollHeight:{get:()=>total},scrollTop:{get:()=>top,set:n=>{top=Math.max(0,Math.min(n,max()))}}
    })
    const snapshot=a.snapshot()
    choice.focus()
    choice.click()
    const queued=a.capture()
    for(const position of ['middle','end']){
      copy.scrollTop=position==='middle'?trace[0].middle:max()
      for(const frame of trace){
        box=frame.box
        top=Math.min(top,max())
        a.resize(frame.h/zoom)
        assert.ok(a.active()===copy)
        assert.ok(copies.every((c,i)=>c.textContent===texts[i]))
        assert.deepEqual(a.snapshot(),snapshot)
        if(position==='middle')assert.equal(top,frame.middle)
        else{
          const gap=max()-top
          assert.equal(gap,variant==='study'?0:trace[0].box-box)
          const id=variant+' scale '+zoom
          const stats=totals[id]??={n:0,behind:0,largest:0}
          stats.n++
          if(gap>1)stats.behind++
          stats.largest=Math.max(stats.largest,gap)
        }
      }
    }
    const [back]=a.all('.ask-back-to-drafts')
    back.focus()
    group.open=false
    back.click()
    assert.ok(a.active()===choice && (draft!=='1'||group.open))
    await a.refresh(width==='390'?'one':'changed')
    const focus=a.active()
    box=80
    const oldTop=top
    queued()
    back.click()
    choice.click()
    assert.ok(!a.observing()&&a.active()===focus&&top===oldTop)
    assert.equal(a.all('.ask-copy,.ask-back-to-drafts,.ask-step-detail').length,0)
    if(width==='390'){
      assert.equal(await a.ask('Blocked'),null)
      await a.refresh('changed')
    }
    assert.ok(await a.ask('Fresh'))
    cases++
  }
}
console.log(cases,'simulated viewer cases and nine boundaries passed',totals)
