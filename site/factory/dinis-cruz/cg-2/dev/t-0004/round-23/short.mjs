// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
function pinned(name,sha){
  const s=readFileSync(name,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(sha),name)
  return s
}
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
const tasks=Object.fromEntries(Object.entries(fixtures).filter(([p])=>p.startsWith('crm/tasks/')))
import {delayCopy,holdReplies} from './replies.mjs'
const pins={
  candidate:['79ba093f61492563','31efa33996fbd0b6'],
  combined:['75089c2f8de3cfb2','0e434f076b53f03d'],
  compat:['e0c24fc93d2a258e','2827b13a7110dc7f']
}
import {study} from './fit.mjs'
async function open(build,name,modified,steps,width,height){
  const initial='normal'
  const root=build+'/out/'
  const [page,script]=pins[build]
  const linked=name==='linked'
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode=initial,response
  let calls=0,moves=0,scrolls=0,lists=0
  Object.defineProperty(document,'activeElement',{get:()=>focus})
  HTMLElement.prototype.focus=function(){focus=this;moves++}
  HTMLElement.prototype.scrollIntoView=function(){scrolls++}
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      lists++
      const paths=Object.keys(tasks)
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      paths.push('manifest.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:mode==='unspecified'?undefined:mode==='private'})
      if(mode==='one'&&path.includes('0042'))throw Error('offline')
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      return JSON.stringify(tasks[path])
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{calls++;const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=script=>runInNewContext(script,ctx)
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  const queue=holdReplies()
  window.delayed=queue.hold
  function run(js){return evaluate(delayCopy(modified?study(js):js))}
  if(linked){
    sg.loadCss=async p=>assert.equal(p,'subvaults/crm-ui/app.css')
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(pinned(root+'crm-ui/app.js',script))
    }
    evaluate(source)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(source)
  await tick()
  const all=s=>[...document.querySelectorAll(s)]
  async function refresh(next){
    mode=next
    const button=document.querySelector('.task-panel button')
    button.focus()
    button.click()
    await tick()
  }
  async function ask(next_step){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title:'Choose dates',next_step,owner:'Dev'},why:'Test'})
    document.getElementById('ask-agent').checked=true
    document.getElementById('ask-q').value=next_step
    document.querySelector('.ask-form').dispatchEvent(new CustomEvent('submit',{cancelable:true}))
    await tick()
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  const toggle=document.getElementById('ask-toggle')
  const panel=document.getElementById('ask')
  Object.defineProperty(panel,'clientHeight',{get:()=>height})
  Object.defineProperty(HTMLElement.prototype,'offsetHeight',{configurable:true,get(){
    const group=this.closest('details')
    if(group&&!group.open)return 0
    return measure(width,this.textContent)
  }})
  async function show(){ toggle.click(); await tick(); assert.equal(panel.hidden,false) }
  function escape(){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    focus.dispatchEvent(event)
    assert.equal(panel.hidden,true)
    assert.equal(focus,toggle)
  }
  await show()
  const question=document.getElementById('ask-q')
  const notice=document.getElementById('ask-copy-notice')
  const headline=()=>document.getElementById('ask-status').textContent
  function provider(){
    if(build==='compat'){
      assert.match(headline(),/leave this device/)
      assert.doesNotMatch(headline(),/built into this browser/)
    }else assert.match(headline(),/built into this browser/)
  }
  provider()

  async function request(next){
    const button=await ask(next)
    assert.ok(button)
    const card=button.closest('.ask-proposal')
    button.focus()
    button.click()
    await tick()
    assert.equal(focus,card.querySelector('.ask-result'))
    assert.match(focus.textContent,/Preparing/)
    return card
  }
  const cards=[]
  function close(exit){
    if(exit==='escape')escape()
    else{
      const button=all('.ask-head button')[0]
      button.focus()
      button.click()
      assert.equal(panel.hidden,true)
      assert.equal(focus,toggle)
    }
  }
  async function finish(index,error=false){
    const previous=focus,previousMoves=moves,previousScrolls=scrolls
    queue.release(index,error)
    await tick()
    assert.equal(focus,previous)
    assert.equal(moves,previousMoves)
    if(!cards[index].contains(focus))assert.equal(scrolls,previousScrolls)
  }
  function checkNotice(visible){
    assert.equal(!notice.hidden,visible)
    assert.equal(question.getAttribute('aria-describedby'),visible?notice.id:null)
  }
  for(const step of steps)cards.push(await request(step))
  assert.equal(queue.count(),4)
  return {all,finish,close,show,cards,refresh,checkNotice,provider,ask,
    active:()=>focus,snapshot:()=>[lists,calls,queue.count()]}
}
import {execFileSync} from 'node:child_process'
const cache=new Map()
function measure(width,text){
  const key=width+' '+text
  if(!cache.has(key)){
    const data=execFileSync(process.env.PANGO_PYTHON||'/usr/bin/python3',['measure.py',String(width)],
      {input:JSON.stringify([text]),encoding:'utf8'})
    cache.set(key,JSON.parse(data)[0])
  }
  return cache.get(key)
}
const heights={}
let count=0
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked'])
for(const [width,height] of [[320,480],[390,480],[320,568]])
for(const modified of [false,true])
for(const groupOpen of [true,false])
for(const fail of [false,true]){
  const prefix='Review '+'W'.repeat(720)+' '
  const marker=()=>'[hidden]'
  const steps=[0,1,2,3].map(i=>prefix+marker(i))
  const a=await open(build,surface,modified,steps,width,height)
  for(const i of [2,1,0])await a.finish(i)
  const copies=a.all('.ask-copy')
  const texts=copies.map(c=>c.textContent)
  assert.equal(texts.length,3)
  for(const [i,text] of texts.entries()){
    const record=JSON.parse(text.slice(text.indexOf('\n')))
    assert.ok(record.next_step===steps[i])
  }
  a.close(fail?'close':'escape')
  await a.finish(3,fail)
  await a.show()
  a.provider()
  a.checkNotice(true)
  const before=a.snapshot()
  const choices=a.all('.ask-copy-choices button:not(.ask-full-steps)')
  assert.equal(choices.length,3)
  const group=a.all('.ask-copy-choices details')[0]
  const expand=a.all('.ask-full-steps')[0]
  if(groupOpen)group.open=true
  const compact=choices.map(c=>c.textContent)
  function verify(){
    const labels=[]
    for(const [j,button] of choices.entries()){
      const n=3-j
      const name=copies[n-1].getAttribute('aria-label')
      assert.ok(name.includes('Draft '+n+' · Choose dates'))
      assert.ok(button.textContent.includes('Draft '+n+' · Choose dates'))
      assert.ok(!name.includes('github_')&&!button.textContent.includes('github_'))
      assert.equal(name.split('JSON · ')[1],button.textContent.slice(7))
      labels.push(name)
    }
    assert.equal(new Set(labels).size,3)
    assert.equal(new Set(labels.map(s=>s.split('Next step · ')[1])).size,1)
  }
  verify()
  expand.focus()
  expand.click()
  assert.equal(expand.getAttribute('aria-expanded'),'true')
  if(!groupOpen){
    group.open=true
    group.dispatchEvent(new group.ownerDocument.defaultView.Event('toggle'))
  }
  verify()
  const earliest=choices[2]
  assert.equal(earliest.closest('details'),group)
  const detail=a.all('.ask-step-detail')
  if(modified){
    assert.equal(detail.length,3)
    for(const c of choices){
      const description=detail.find(el=>el.id===c.getAttribute('aria-describedby'))
      assert.ok(description?.textContent==='Next step · '+prefix+'[hidden]')
    }
  }else assert.ok(choices.every(c=>c.textContent.endsWith('[hidden]')))
  earliest.focus()
  earliest.click()
  assert.equal(a.active(),copies[0])
  group.open=false
  const back=a.all('.ask-back-to-drafts')[0]
  back.focus()
  back.click()
  assert.ok(group.open)
  assert.equal(a.active(),earliest)
  const bh=earliest.offsetHeight
  heights[[width,modified?'study':'baseline']]=bh
  assert.equal(bh+16<=height,modified)
  expand.click()
  assert.deepEqual(choices.map(c=>c.textContent),compact)
  assert.equal(a.all('.ask-step-detail').length,0)
  assert.ok(choices.every(c=>!c.hasAttribute('aria-describedby')))
  assert.deepEqual(a.snapshot(),before)
  assert.ok(copies.every((c,i)=>c.textContent===texts[i]))
  expand.click()
  await a.refresh(fail?'one':'changed')
  assert.equal(a.all('.ask-step-detail,.ask-copy,.ask-back-to-drafts,.ask-copy-choices button').length,0)
  a.checkNotice(false)
  const focus=a.active()
  earliest.click();expand.click();back.click()
  assert.equal(a.active(),focus)
  if(fail){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  count++
}
console.log(count,'checks passed. Estimated heights in CSS pixels',heights)
