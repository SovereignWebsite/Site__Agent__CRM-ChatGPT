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
  candidate:['b28c7dbedde679c9','65bb7df68f6839b5'],
  combined:['12669874d88ccaed','9a806fcc4f5be288'],
  compat:['44397424c4f85a81','bcb2673d9ef082eb']
}
async function open(build,name,policy){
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
    available:async()=>policy==='unavailable'?{ok:false,reason:'EPERM'}:{ok:true},models:async()=>[],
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
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev'},why:'Test'})
    document.getElementById('ask-agent').checked=true
    document.getElementById('ask-q').value=title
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
  if(policy){
    const gate=document.getElementById('ask-gate')
    const go=document.getElementById('ask-go')
    if(policy==='unavailable'){
      assert.equal(await ask('review'),null)
      assert.equal(all('.ask-search').length,1)
      if(build==='compat')assert.match(headline(),/not granted llm.chat/)
      assert.equal(calls,0)
      return
    }
    provider()
    assert.ok(gate.hidden)
    const first=await ask('Before')
    first.focus()
    first.click()
    await tick()
    const before=calls
    assert.ok(before>0)
    assert.equal(queue.count(),1)
    escape()
    await refresh(policy)
    await show()
    provider()
    queue.release(0)
    await tick()
    assert.equal(all('.ask-copy').length,0)
    assert.equal(all('.ask-proposal .ask-earlier').length,1)
    assert.equal(gate.hidden,false)
    assert.equal(calls,before)
    if(policy==='private'){
      assert.match(gate.textContent,/Ask is off/)
      assert.equal(go.disabled,true)
      assert.equal(question.disabled,true)
      assert.equal(await ask('Blocked'),null)
      assert.equal(calls,before)
    }else{
      assert.match(gate.textContent,/does not say whether/)
    }
    await refresh('normal')
    assert.equal(gate.hidden,true)
    assert.equal(go.disabled,false)
    assert.ok(await ask('Explicit new request'))
    assert.ok(calls>before)
    return
  }
  provider()
  const initialLists=lists
  async function request(title){
    const button=await ask(title)
    assert.ok(button)
    const card=button.closest('.ask-proposal')
    button.focus()
    button.click()
    await tick()
    assert.equal(focus,card.querySelector('.ask-result'))
    assert.match(focus.textContent,/Preparing/)
    return card
  }
  const cards=[await request('First'),await request('Second')]
  assert.equal(queue.count(),2)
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
  function copy(index,title){
    const text=cards[index].querySelector('.ask-copy')?.textContent
    assert.ok(text,title)
    const [path,...body]=text.split('\n')
    const record=JSON.parse(body.join('\n'))
    assert.equal(record.title,title)
    assert.equal(record.owner,'Dev')
    assert.equal(path,'crm/tasks/'+record.id+'.json')
    assert.equal(record.id,'org-task000'+(build==='candidate'?1:index+1))
    return text
  }
  function dismissed(index){
    const card=cards[index]
    assert.match(card.querySelector('.ask-result').textContent,/dismissed/)
    assert.equal(card.querySelector('.ask-copy'),null)
    assert.doesNotMatch(card.textContent,/Synthetic error/)
  }
  return {all,ask,queue,cards,request,close,finish,copy,dismissed,refresh,checkNotice,
    async reopen(){
      await show()
      assert.equal(focus,question)
      provider()
    },
    unchanged(){assert.equal(lists,initialLists)}}
}
let cases=0
for(const build of Object.keys(pins))
for(const surface of ['standalone','linked']){
  for(const policy of ['private','unspecified','unavailable'])await open(build,surface,policy)
  for(const exit of ['escape','close'])
  for(const error of [false,true])
  for(const mode of ['hidden','reopen','third','refresh','partial','both','neither','forward']){
    const a=await open(build,surface)
    const winner=mode==='forward'?0:1
    const pending=1-winner
    const refresh=mode==='refresh'||mode==='partial'
    let text
    if(mode!=='neither'){
      await a.finish(winner)
      text=a.copy(winner,winner?'Second':'First')
      assert.equal(a.queue.count(),1)
    }
    if(mode==='both')await a.finish(pending,error)
    a.close(exit)
    if(mode==='neither')await a.finish(winner)
    if(mode==='hidden')await a.finish(pending,error)
    if(refresh)await a.refresh(mode==='refresh'?'changed':'one')
    await a.reopen()
    a.checkNotice(!refresh&&mode!=='both')
    if(mode==='third'){
      a.cards.push(await a.request('Third'))
      a.checkNotice(false)
      await a.finish(2)
      a.copy(2,'Third')
    }
    if(!['both','hidden'].includes(mode))await a.finish(pending,error)
    assert.equal(a.queue.count(),0)
    if(refresh){
      assert.equal(a.all('.ask-copy').length,0)
      assert.equal(a.all('.ask-proposal .ask-earlier').length,2)
      a.checkNotice(false)
      if(mode==='partial'){
        assert.equal(await a.ask('Blocked'),null)
        await a.refresh('changed')
      }
      const newCard=await a.request('After retry')
      a.cards.push(newCard)
      await a.finish(2)
      assert.match(newCard.querySelector('.ask-copy').textContent,/org-task0002\.json/)
    }else{
      a.unchanged()
      a.checkNotice(!['both','third'].includes(mode))
      if(mode!=='neither')assert.equal(a.copy(winner,winner?'Second':'First'),text)
      else a.dismissed(winner)
      if(mode!=='both')a.dismissed(pending)
      else if(error)assert.match(a.cards[pending].textContent,/Synthetic error/)
      else a.copy(pending,'First')
      if(mode==='third')a.copy(2,'Third')
    }
    cases++
  }
  console.log(build,surface,'32 reply and 3 provider checks passed')
}
console.log(cases,'reply checks and 18 provider checks passed')
