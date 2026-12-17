// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import {nextTaskId} from './reserve.mjs'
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
async function open(name,initial='normal',guard=false){
  const linked=name==='linked'
  const html=name==='old'?pinned('old.html','ef1b8eb6b54d754f'):
    linked?pinned('out/loader/index.html','0409f435dba4d16d'):
    pinned('out/crm-ui/index.html','d33bfebe4652cf65')
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode=initial,response,hold,chatHold
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      if(mode==='listing')throw Error('offline')
      const paths=mode==='empty'?[]:Object.keys(tasks)
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      if(mode==='nested')paths.push('crm/tasks/t-0042/evidence/note.json','board/tasks/t-0043/extra.json')
      if(mode.startsWith('deleted'))paths.push(mode==='deletedBoard'?'board/tasks/org-task0001.json':'crm/tasks/org-task0001.json')
      paths.push('manifest.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(mode==='held')await hold
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false,layout:mode==='deletedBoard'?'board/1':undefined})
      if(path.includes('/evidence/')||path.endsWith('extra.json'))return '{"label":"Evidence"}'
      if(mode.startsWith('deleted')&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',deleted:{by:'Dev',at:'2026-12-16T09:20:00Z'}})
      if(mode==='both'||(mode==='one'&&path.includes('0042')))throw Error('offline')
      if(mode==='noOwner'&&path.includes('0042'))return JSON.stringify({...tasks[path],owner:''})
      if(mode==='bad'&&path.includes('0042'))return '{'
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      return JSON.stringify(tasks[path])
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
    if(guard){
      const start=js.indexOf('function nextTaskId(v) {')
      const end=js.indexOf('\n}',start)+2
      assert.ok(start>0 && end>start)
      js=js.slice(0,start)+nextTaskId.toString()+js.slice(end)
    }
    return evaluate(js.replace(hook,'  window.testTurn=runAgent;\n'+hook))
  }
  if(linked){
    sg.loadCss=async p=>assert.equal(p,'subvaults/crm-ui/app.css')
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(pinned('out/crm-ui/app.js','5a64d2b4d9172a40'))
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
    gone:()=>evaluate('V.gone.task.length'),
    overview:()=>document.querySelector('nav button[data-view=overview]').click(),
    pauseChat(){let release;chatHold=new Promise(r=>release=r);return release},
    delay(){let release;hold=new Promise(r=>release=r);return release}}
}
for(const name of process.argv.includes('--old')?['old','standalone','linked']:['standalone','linked']){
  const old=name==='old'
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
      assert.equal(app.state().rows,old?2:0)
      assert.match(app.state().status,old?/2 open tasks/:/unavailable/)
    }
    if(mode==='nested'){
      assert.equal(app.state().rows,old?0:2)
      assert.equal(app.state().parsed,old?0:2)
    }else if(mode==='empty'){
      assert.match(app.state().status,/0 open tasks/)
      assert.ok(await app.ask())
    }else if(mode==='delayed'){
      reply()
      assert.equal(await pending,null)
    }else if(!['recover','changed'].includes(mode)){
      assert.equal(await app.ask(),null)
      if(mode!=='held' && !(old&&mode==='interrupted'))assert.match(app.state().status,/unavailable/)
    }
    if(prior)assert.equal(await app.confirm(prior),null)
    release()
    await tick()
    await app.refresh('changed')
    const copy=await app.confirm(await app.ask())
    assert.match(copy,/org-task0002\.json/)
    await app.refresh('one')
    if(!old)assert.equal(app.all('.ask-copy').length,0)
    console.log(name,mode,old&&['nested','interrupted'].includes(mode)?'baseline failure reproduced':'PASS')
  }
}
for(const name of ['standalone','linked']){
  for(const mode of ['deleted','deletedBoard']){
    for(const guard of [false,true]){
      const app=await open(name,'normal',guard)
      await app.ask()
      await app.refresh(mode)
      assert.equal(app.state().rows,2)
      assert.equal(app.gone(),1)
      const path=(await app.confirm(await app.ask())).split('\n')[0]
      const prefix=mode==='deletedBoard'?'board':'crm'
      assert.equal(path,prefix+'/tasks/org-task000'+(guard?'2':'1')+'.json')
      console.log(name,mode,guard?'study':'PR',path)
    }
  }
}
