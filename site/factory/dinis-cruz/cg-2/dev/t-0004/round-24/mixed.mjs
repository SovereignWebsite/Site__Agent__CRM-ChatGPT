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
  candidate:['b688fa465d74321f','faf7d30502200389'],
  combined:['d1d5c4f6b41d5f4b','171dc8ea9e2d2013'],
  compat:['da9bc313d7ea8701','cde5af21733e9a6b']
}
async function open(build,name,steps,width,height){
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
  let observer
  class ResizeObserver {
    constructor(cb){this.cb=cb}
    observe(target){assert.equal(target.id,'ask');observer=this}
    disconnect(){if(observer===this)observer=null}
  }
  const ctx={ResizeObserver,Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=script=>runInNewContext(script,ctx)
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  const queue=holdReplies()
  window.delayed=queue.hold
  function run(js){return evaluate(delayCopy(js))}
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
    return measure(Math.min(width,420),this.textContent)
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
    resize(w,h){width=w;height=h;observer?.cb()},
    observing:()=>!!observer,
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
// Same title, three lengths. Rotate the step behind the disclosure.
const pool=['Review '+'W'.repeat(600)+' [hidden]','Check availability','Review '+'W'.repeat(1100)+' [hidden]']
let count=0
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked'])
for(const [width,height] of [[320,480],[390,480]])
for(let i=0;i<3;i++)
for(const stage of ['choice','copy','back'])
for(const exit of ['escape','close']){
  const steps=[...pool.slice(i),...pool.slice(0,i),'Late']
  const a=await open(build,surface,steps,width,height)
  for(const j of [2,1,0])await a.finish(j)
  const copies=a.all('.ask-copy')
  const texts=copies.map(c=>c.textContent)
  assert.equal(texts.length,3)
  for(const [j,text] of texts.entries()){
    assert.equal(JSON.parse(text.slice(text.indexOf('\n'))).next_step,steps[j])
  }
  a.close(exit)
  await a.finish(3,exit==='close')
  await a.show()
  a.checkNotice(true)
  a.provider()
  const before=a.snapshot()
  const root='.ask-copy-choices '
  const choices=a.all(root+'button:not(.ask-full-steps)')
  const [group]=a.all(root+'details')
  const [summary]=a.all(root+'summary')
  const [expand]=a.all('.ask-full-steps')
  const target=choices[2]
  const order=[choices[0],choices[1],summary,target,expand]
  assert.equal(choices.length,3)
  assert.equal(target.closest('details'),group)
  group.open=true
  expand.focus()
  expand.click()
  function verify(separated){
    assert.ok(group.open&&a.observing())
    assert.equal(expand.getAttribute('aria-expanded'),'true')
    const actual=a.all(root+'button,'+root+'summary,'+root+'[tabindex],'+root+'a[href]')
    assert.equal(actual.length,order.length)
    assert.ok(order.every((el,k)=>el===actual[k]&&!el.hasAttribute('disabled')&&!el.hasAttribute('tabindex')))
    const details=a.all('.ask-step-detail')
    assert.equal(details.length,separated.length)
    for(const [k,choice] of choices.entries()){
      const n=3-k,step=steps[n-1],label=choice.textContent
      assert.ok(label.startsWith('Review Draft '+n+' · Choose dates'))
      assert.equal(copies[n-1].getAttribute('aria-label'),'Task path and draft JSON · '+label.slice(7))
      if(separated.includes(step)){
        const detail=choice.nextElementSibling
        assert.ok(details.includes(detail)&&detail.id===choice.getAttribute('aria-describedby'))
        assert.equal(detail.textContent,'Next step · '+step)
      }else{
        assert.ok(!choice.hasAttribute('aria-describedby'))
        assert.ok(label.endsWith(step))
      }
    }
    assert.ok(copies.every((c,j)=>c.textContent===texts[j]))
    assert.deepEqual(a.snapshot(),before)
  }
  const phone=[pool[0],pool[2]]
  verify(phone)
  function widen(){
    const focused=a.active()
    a.resize(1366,768)
    assert.equal(a.active(),focused)
    verify(phone) // Already separated descriptions stay in place until shortened.
  }
  target.focus()
  if(stage==='choice')widen()
  target.click()
  assert.equal(a.active(),copies[0])
  if(stage==='copy')widen()
  const [back]=a.all('.ask-back-to-drafts')
  back.focus()
  if(stage==='back')widen()
  group.open=false
  back.click()
  assert.equal(a.active(),target)
  verify(phone)
  expand.focus()
  expand.click()
  assert.ok(!a.observing())
  assert.equal(a.all('.ask-step-detail').length,0)
  assert.ok(choices.every(c=>!c.hasAttribute('aria-describedby')))
  expand.click()
  verify([pool[2]])
  target.focus()
  a.resize(width,height)
  assert.equal(a.active(),target)
  verify(phone)
  await a.refresh(exit==='close'?'one':'changed')
  assert.ok(!a.observing())
  assert.equal(a.all('.ask-step-detail,.ask-copy,.ask-back-to-drafts,.ask-copy-choices button').length,0)
  a.checkNotice(false)
  const focus=a.active()
  target.click();expand.click();back.click()
  assert.equal(a.active(),focus)
  if(exit==='close'){
    assert.equal(await a.ask('Blocked'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('Fresh'))
  count++
}
console.log(count,'simulated phone → desktop → phone cases passed')
