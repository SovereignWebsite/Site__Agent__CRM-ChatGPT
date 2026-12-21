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
async function open(name,initial='normal'){
  const linked=name==='linked'
  const html=name==='team'?pinned('team.html','109f32fc6d178a05'):linked?pinned('../labels/vov/loader/index.html','0409f435dba4d16d'):
    pinned('../labels/vov/crm-ui/index.html','852e1274cd4e86d5')
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode=initial,response,hold,chatHold
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  let listed=[]
  const read=new Map()
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      if(mode==='listing')throw Error('offline')
      const paths=mode==='empty'?[]:Object.keys(tasks)
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      if(mode==='nested')paths.push('crm/tasks/t-0042/evidence/note.json','board/tasks/t-0043/extra.json')
      listed=[...paths]
      read.clear()
      paths.push('manifest.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(mode==='held')await hold
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false})
      if(path.includes('/evidence/')||path.endsWith('extra.json'))return '{"label":"Evidence"}'
      if(mode==='both'||(mode==='one'&&path.includes('0042')))throw Error('offline')
      if(mode==='noOwner'&&path.includes('0042'))return JSON.stringify({...tasks[path],owner:''})
      if(mode==='bad'&&path.includes('0042'))return '{'
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      const data=JSON.stringify(tasks[path])
      read.set(path,new TextEncoder().encode(data))
      return data
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{if(chatHold)await chatHold;const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=script=>runInNewContext(script,ctx)
  // Execute the viewer including startup. Expose the panel's existing runAgent
  // closure so the test can bypass typing and use a scripted local provider.
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  function run(js){
    const hook='  return { refresh: () => { if (!panel.hidden)'
    assert.ok(js.includes(hook))
    return evaluate(js.replace(hook,'  window.testTurn=runAgent;\n'+hook))
  }
  if(linked){
    sg.loadCss=async p=>assert.equal(p,'subvaults/crm-ui/app.css')
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(pinned('../labels/vov/crm-ui/app.js','98a911d34b43d444'))
    }
    evaluate(source)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(source)
  await tick()
  assert.ok(window.testTurn,document.getElementById('main').textContent.slice(0,160))
  const all=s=>[...document.querySelectorAll(s)]
  const state=()=>({
    listed:evaluate('ALL.filter(f=>f.path.includes("/tasks/")).length'),
    read:evaluate('Object.values(RAWTEXT).filter(Boolean).length'),
    parsed:evaluate('V.tasks.length'),
    status:document.querySelector('#task-status')?.textContent,
    rows:all('.task-list summary').length
  })
  async function refresh(next){
    mode=next
    const button=document.querySelector('.task-panel button')
    if(button)button.click()
    else await evaluate('start()')
    await tick()
    return state()
  }
  async function ask(){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title:'Synthetic review',owner:'Dev'},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  async function confirm(button){
    const before=all('.ask-copy').length
    button.click()
    await tick()
    return all('.ask-copy').length>before?all('.ask-copy').at(-1).textContent:null
  }
  return {state,refresh,ask,confirm,all,
    evidence:async()=>[listed.length,read.size,(await evidenceState(listed,p=>read.get(p))).state],
    gone:()=>evaluate('V.gone.task.length'),
    overview:()=>document.querySelector('nav button[data-view=overview]').click(),
    pauseChat(){let release;chatHold=new Promise(r=>release=r);return release},
    delay(){let release;hold=new Promise(r=>release=r);return release}}
}
// Count completed fixture reads independently of the viewer's model.
// Only use the evidence probe with these four plain task listings.
pinned('board.mjs','44b994405ed35452')
pinned('adapter.mjs','0db4a3b9853eed50')
const {evidenceState}=await import('./adapter.mjs')
for(const name of ['team','standalone','linked']){
  for(const [mode,n,r,state] of [['one',2,1,'incomplete'],['both',2,0,'incomplete'],
    ['empty',0,0,'absent'],['normal',2,2,'loaded']]){
    const app=await open(name,mode)
    const probe=await app.evidence()
    assert.deepEqual(probe,[n,r,state])
    const s=app.state()
    const proposed=!!await app.ask()
    const blocked=name!=='team'&&r<n
    console.log(name,mode,...probe,s.parsed,proposed?'proposal':'blocked')
    assert.equal(s.parsed,blocked?0:r)
    assert.equal(proposed,!blocked)
    if(name!=='team'){
      assert.equal(s.status.includes('unavailable'),blocked)
      assert.equal(s.rows,blocked?0:r)
      if(mode==='empty')assert.match(s.status,/0 open tasks/)
    }
    const recovered=await app.refresh('normal')
    assert.deepEqual(await app.evidence(),[2,2,'loaded'])
    assert.equal(recovered.parsed,2)
    assert.ok(await app.ask())
  }
}
for(const name of ['standalone','linked']){
  for(const mode of ['nested','interrupted','held','one','both','listing','bad','noOwner','delayed','changed','recover','empty']){
    const app=await open(name,mode==='recover'?'one':'normal')
    const release=app.delay()
    const reply=app.pauseChat()
    const pending=app.ask()
    await tick()
    if(mode!=='delayed')reply()
    const prior=mode==='delayed'?null:await pending
    if(mode!=='delayed')assert.equal(!!prior,mode!=='recover')
    const next=['recover','delayed'].includes(mode)?'changed':mode==='interrupted'?'held':mode
    await app.refresh(next)
    if(mode==='interrupted'){
      app.overview()
      release()
      await tick()
      assert.equal(app.state().rows,0)
      assert.match(app.state().status,/unavailable/)
    }
    if(mode==='nested'){
      assert.equal(app.state().rows,2)
      assert.equal(app.state().parsed,2)
    }else if(mode==='empty'){
      assert.match(app.state().status,/0 open tasks/)
      assert.ok(await app.ask())
    }else if(mode==='delayed'){
      reply()
      assert.equal(await pending,null)
    }else if(!['recover','changed'].includes(mode)){
      assert.equal(await app.ask(),null)
      if(mode!=='held')assert.match(app.state().status,/unavailable/)
    }
    if(prior)assert.equal(await app.confirm(prior),null)
    release()
    await tick()
    await app.refresh('changed')
    const copy=await app.confirm(await app.ask())
    assert.match(copy,/org-task0002\.json/)
    await app.refresh('one')
    assert.equal(app.all('.ask-copy').length,0)
    console.log(name,mode,'PASS')
  }
}
