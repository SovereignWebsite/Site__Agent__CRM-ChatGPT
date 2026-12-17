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
  candidate:['53ab282af4af58d4','66caf0d120f5e171'],
  combined:['601981f1f4f24add','d400a728712363bd'],
  compat:['8d29052354c2dfaf','c7359cfa34068699']
}
import {study} from './labels.mjs'
async function open(build,name,modified){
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
  const initialLists=lists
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
  const steps=['Check availability','Send agenda','Reserve room']
  for(const next of steps)cards.push(await request(next))
  assert.equal(queue.count(),3)
  const jump=document.getElementById('ask-review-copy')
  const targets=()=>[jump,...all('.review-other')].filter(n=>!n.hidden)
  const snapshot=()=>[lists,calls,queue.count()]
  return {requestIfAvailable:ask,cards,finish,close,show,targets,notice,steps,refresh,checkNotice,request,provider,snapshot,
    active:()=>focus,unchanged:()=>assert.equal(lists,initialLists)}
}
const results={baseline:0,study:0,notLastCompletion:0,ambiguous:0}
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked'])
for(const modified of [false,true])
for(const pending of [0,1,2])
for(const reverse of [false,true])
for(const exit of ['escape','close'])
for(const error of [false,true]){
  const a=await open(build,surface,modified)
  const ready=[0,1,2].filter(i=>i!==pending)
  const order=reverse?[...ready].reverse():ready
  for(const i of order)await a.finish(i)
  const copies=ready.map(i=>a.cards[i].querySelector('.ask-copy'))
  const texts=copies.map(n=>n.textContent)
  const ids=texts.map((text,j)=>{
    const [path,...lines]=text.split('\n')
    const t=JSON.parse(lines.join('\n'))
    assert.equal(t.title,'Choose dates')
    assert.equal(t.next_step,a.steps[ready[j]])
    assert.equal(path,'crm/tasks/'+t.id+'.json')
    return t.id
  })
  assert.equal(new Set(ids).size,build==='candidate'?1:2)
  a.close(exit)
  await a.finish(pending,error)
  await a.show()
  a.provider()
  a.checkNotice(true)
  assert.match(a.notice.textContent,/2 drafts available/)
  assert.match(a.cards[pending].textContent,/dismissed/)
  assert.equal(a.cards[pending].querySelector('.ask-copy'),null)
  const labels=copies.map(n=>n.getAttribute('aria-label'))
  const links=a.targets()
  const before=a.snapshot()
  links[0].click()
  assert.equal(a.active(),copies[1])
  if(!modified){
    assert.equal(links.length,1)
    assert.equal(labels[0],labels[1])
    for(const step of a.steps)assert.ok(!a.notice.textContent.includes(step))
    results.ambiguous++
    if(a.active()!==a.cards[order.at(-1)].querySelector('.ask-copy'))results.notLastCompletion++
    results.baseline++
  }else{
    assert.equal(links.length,2)
    assert.notEqual(labels[0],labels[1])
    assert.ok(a.notice.textContent.includes(a.steps[ready[1]]))
    for(const [j,link] of links.entries()){
      const i=ready[1-j]
      assert.ok(link.textContent.includes(a.steps[i]))
      assert.ok(labels[1-j].includes(a.steps[i]))
      assert.ok(link.textContent.includes('Draft '+(i+1)))
      link.click()
      assert.equal(a.active(),copies[1-j])
    }
    results.study++
  }
  a.unchanged()
  assert.deepEqual(a.snapshot(),before)
  assert.deepEqual(copies.map(n=>n.textContent),texts)
  if(error)await a.request('A new request')
  else await a.refresh('changed')
  a.checkNotice(false)
  assert.equal(a.targets().length,0)
  if(!error)for(const c of copies)assert.equal(c.isConnected,false)
  const after=a.active()
  for(const link of links)link.click()
  assert.equal(a.active(),after)
}
console.log(results)
assert.deepEqual(results,{baseline:144,study:144,notLastCompletion:72,ambiguous:144})
// Same title AND step. Keep the two matching cards distinct even when the
// earlier suggestion has the same ID. Exercise the collapsed earlier group.
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked']){
  const a=await open(build,surface,true)
  a.cards.push(await a.request(a.steps[0]))
  await a.finish(3)
  await a.finish(0)
  await a.finish(2)
  a.close('escape')
  await a.finish(1)
  await a.show()
  const links=a.targets()
  assert.equal(links.length,3)
  assert.equal(new Set(links.map(link=>link.textContent)).size,3)
  const group=links[1].closest('details')
  assert.ok(group)
  group.open=true
  for(const [j,i] of [3,2,0].entries()){
    links[j].click()
    assert.equal(a.active(),a.cards[i].querySelector('.ask-copy'))
  }
  await a.refresh('one')
  assert.equal(a.targets().length,0)
  a.checkNotice(false)
  assert.equal(await a.requestIfAvailable('Blocked'),null)
}
console.log('6 grouped checks passed')
