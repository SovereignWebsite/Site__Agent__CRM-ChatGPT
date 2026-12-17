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
  candidate:['4a111d842dbbffd2','58351937517bba52'],
  combined:['d1fd22dd4c698631','e42d035556ce4550'],
  compat:['504b1e052165209a','924cd488f8c58126']
}
import {study} from './steps.mjs'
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
const words=['Monday','Tuesday','Wednesday','Thursday']
const prefix='Before confirming the next date for the pilot, arrange a review on '
const steps=words.map(day=>prefix+day+' with the team and circulate the agreed agenda before the meeting.')
assert.equal(new Set(steps.map(s=>s.slice(0,48))).size,1)
const totals={original:0,study:0,originalShared:0,studyDistinct:0}
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked'])
for(const modified of [false,true])
for(const pending of [0,3])
for(const reverse of [false,true])
for(const exit of ['escape','close'])
for(const partial of [false,true]){
  const a=await open(build,surface,modified)
  const ready=[0,1,2,3].filter(i=>i!==pending).reverse()
  for(const i of reverse?ready:[...ready].reverse())await a.finish(i)
  const copies=ready.map(i=>a.cards[i].querySelector('.ask-copy'))
  const content=copies.map((copy,j)=>{
    const [path,...lines]=copy.textContent.split('\n')
    const record=JSON.parse(lines.join('\n'))
    assert.equal(record.title,'Choose dates')
    assert.equal(record.next_step,steps[ready[j]])
    assert.equal(path,'crm/tasks/'+record.id+'.json')
    return copy.textContent
  })
  a.close(exit)
  await a.finish(pending,partial)
  await a.show()
  a.checkNotice(true)
  a.provider()
  assert.equal(a.cards[pending].querySelector('.ask-copy'),null)
  const before=a.snapshot()
  const buttons=a.all('.ask-copy-choices button:not(.ask-full-steps)')
  const group=a.all('.ask-copy-choices details')[0]
  const toggle=a.all('.ask-full-steps')[0]
  assert.equal(buttons.length,3)
  assert.equal(buttons[2].closest('details'),group)
  const short=buttons.map(b=>b.textContent)
  const distinct=new Set(short.map(label=>label.split('Next step · ')[1])).size
  if(modified){
    assert.equal(distinct,3)
    assert.ok(toggle)
    totals.studyDistinct++
  }else{
    assert.equal(distinct,1)
    assert.equal(toggle,undefined)
    totals.originalShared++
  }
  group.open=true
  for(const [j,button] of buttons.entries()){
    const i=ready[j]
    assert.ok(button.textContent.includes('Draft '+(i+1)))
    const label=copies[j].getAttribute('aria-label')
    assert.ok(label.includes('Draft '+(i+1)))
    if(modified){
      assert.ok(label.includes(words[i]))
      assert.ok(button.textContent.includes(words[i]))
    }
    button.focus()
    button.click()
    assert.equal(a.active(),copies[j])
    const back=copies[j].nextElementSibling
    assert.ok(back.matches('.ask-back-to-drafts'))
    back.focus()
    back.click()
    assert.equal(a.active(),button)
    assert.ok(group.open)
  }
  if(modified){
    toggle.focus()
    toggle.click()
    assert.equal(a.active(),toggle)
    assert.ok(group.open)
    buttons.forEach((b,j)=>{
      assert.ok(b.textContent.includes(steps[ready[j]]))
      assert.ok(copies[j].getAttribute('aria-label').includes(steps[ready[j]]))
    })
    buttons[2].click()
    group.open=false
    copies[2].nextElementSibling.click()
    assert.ok(group.open)
    assert.equal(a.active(),buttons[2])
    toggle.click()
    assert.deepEqual(buttons.map(b=>b.textContent),short)
  }
  assert.deepEqual(copies.map(c=>c.textContent),content)
  assert.deepEqual(a.snapshot(),before)
  const back=a.all('.ask-back-to-drafts')[0]
  await a.refresh(partial?'one':'changed')
  a.checkNotice(false)
  assert.equal(a.all('.ask-copy,.ask-copy-choices button,.ask-back-to-drafts').length,0)
  const after=a.active()
  for(const b of buttons)b.click()
  if(modified){back.click();toggle.click()}
  assert.equal(a.active(),after)
  if(partial){
    assert.equal(await a.ask('No draft'),null)
    await a.refresh('changed')
  }
  assert.ok(await a.ask('New draft'))
  totals[modified?'study':'original']++
}
console.log(totals)
