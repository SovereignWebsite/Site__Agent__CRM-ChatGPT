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
import {route} from './routes.mjs'
import {createReviewer} from './review.mjs'
pinned('board.mjs','44b994405ed35452')
pinned('adapter.mjs','0db4a3b9853eed50')
const {indexTasks}=await import('./adapter.mjs')
const pins={
  candidate:['97d1e394efeb713d','c8f79ddee6955bab'],
  combined:['68faaae8a1954801','bbd8928d8e691753'],
  compat:['14a7a9b729b281a3','d90780852f86e04b']
}
async function open(build,linked,files){
  const root=build+'/out/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,response
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const sg={app:{writable:false},vfs:{
    list:async()=>[...Object.keys(files),'manifest.json'].map(path=>({path})),
    readText:async path=>{
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false})
      if(!files[path])throw Error('offline')
      return JSON.stringify(files[path])
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{const content=response;response='{"answer":"Finished"}';return {content}}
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
      await run(pinned(root+'crm-ui/app.js',script))
    }
    evaluate(source)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(source)
  await tick()
  assert.ok(window.testTurn,document.getElementById('main').textContent.slice(0,160))
  const all=s=>[...document.querySelectorAll(s)]
  const state=()=>({
    parsed:evaluate('V.tasks.length'),
    status:document.querySelector('#task-status')?.textContent,
    rows:all('.task-list summary').length
  })
  async function refresh(next){
    files=next
    focus=null
    const button=document.querySelector('.task-panel button')
    button.click()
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
  return {all,refresh,ask,confirm,focus:()=>focus,
    path:()=>evaluate("V.board_paths.tasks.get('t-0043')")}
}

// This host only exposes a target when the whole listing parsed uniquely.
// Deliberately let lookup by ID return the new path to test the reviewer.
function host(files,version='v1'){
  const {path,t}=indexTasks(Object.entries(files)).get('t-0043')
  return {datasetId:'sample',recordRevision:version,path,task:t}
}
function origin(files,operation){
  const {task,...meta}=host(files)
  return {...meta,proposal:{schema:'crm.change-proposal/1',id:task.id,owner:task.owner,
    base:task.updated_at,stage:'working',next_step:'Confirm date',reason:'Agenda ready',
    requester:'Design',operation}}
}
async function check(source,target,expected){
  let reads=0
  const gate=createReviewer({readOrigin:()=>source,readTarget:path=>{
    reads++
    assert.equal(path,source.path)
    return target()
  }})
  const result=await gate.review(source.proposal)
  assert.equal(result.state,expected)
  assert.equal(result.ready,expected==='Ready for owner review')
  assert.equal(reads,expected==='Source record mismatch'?0:1)
}
const ready='Ready for owner review'
for(const from of ['crm','board']){
  const r=route(fixtures,from,'move')
  const old=origin(r.initial,'first')
  assert.deepEqual(r.initial[r.old],r.retry[r.next])
  for(const failed of Object.values(r.failed))
    await check(old,()=>host(failed),'Context unavailable')
  await check(old,()=>host(r.retry),'Different record')
  await check(old,()=>host(r.initial,'v2'),'Record changed')
  await check(old,()=>host(route(fixtures,from,'owner').retry),'Record changed')
  await check(old,()=>host(route(fixtures,from,'same').retry),ready)
  await check(origin(r.retry,'second'),()=>host(r.retry),ready)
  for(const path of ['other/tasks/t-0043.json',r.old+'/task.json','/'+r.old,
      'board/tasks/../tasks/t-0043.json',from+'/tasks/t-0042.json'])
    await check({...old,path},()=>host(r.initial),'Source record mismatch')
}
console.log('28 review checks passed')

for(const build of Object.keys(pins))for(const linked of [false,true]){
  let passes=0
  for(const from of ['crm','board'])for(const outcome of ['same','move','owner']){
    const r=route(fixtures,from,outcome)
    for(const [failure,files] of Object.entries(r.failed)){
      const app=await open(build,linked,r.initial)
      const {all,focus}=app
      const rows=()=>all('.task-list details')
      const button=()=>all('.task-panel button')[0]
      const restore=()=>all('.task-panel')[0].dataset.restore
      const prior=await app.ask()
      assert.ok(prior)
      assert.equal(rows()[1].dataset.path,r.old)
      rows()[1].setAttribute('open','')
      const failed=await app.refresh(files)
      assert.match(failed.status,/total unavailable/)
      assert.equal(failed.rows,0)
      assert.equal(failed.parsed,0)
      assert.equal(restore(),r.old)
      assert.ok(focus()===button())
      assert.ok((await app.ask())===null)
      assert.ok((await app.confirm(prior))===null)
      const recovered=await app.refresh(r.retry)
      assert.match(recovered.status,/2 open tasks/)
      assert.equal(recovered.rows,2)
      assert.equal(app.path(),r.next)
      assert.equal(rows()[0].dataset.path,r.next)
      assert.equal(all('.task-identity').length,2)
      assert.equal(all('.task-identity')[0].textContent,
        't-0043 · Owner '+r.retry[r.next].owner+' · Waiting on Design')
      assert.match(all('.task-identity')[1].textContent,/t-0042 · Owner Design/)
      assert.equal(all('.task-list details[open]').length,0)
      assert.ok(!restore())
      const expected=outcome==='move'?button():rows()[0].querySelector('summary')
      assert.ok(focus()===expected,[build,linked,from,outcome,failure].join(' '))
      assert.ok((await app.confirm(prior))===null)
      const fresh=await app.ask()
      assert.ok(fresh)
      assert.match(await app.confirm(fresh),/org-task0001\.json/)
      await app.refresh(r.back)
      assert.ok(focus()===button())
      assert.equal(all('.ask-copy').length,0)
      passes++
    }
  }
  console.log(build,linked?'linked':'standalone',passes,'retry sequences passed')
}
