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
import {hold} from './hold.mjs'
const pins={
  candidate:['725a751a5b420faa','4dd4751b4bd99a29'],
  combined:['a4a67fc4d58d53d4','a1955dcfabd84d14'],
  compat:['3c0b2fbf5407c9f6','1b0fd18febf90d13']
}
async function open(build,linked,files,omit){
  const root=build+'/out/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,response,calls=0
  HTMLElement.prototype.focus=function(){focus=this; calls++}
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
    if(omit){
      assert.ok(js.includes(omit))
      js=js.replace(omit,'')
    }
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
  return {all,refresh,ask,confirm,focus:()=>focus,calls:()=>calls,
    hold:mode=>hold(sg.vfs,mode),controller:()=>evaluate('taskLoad'),
    dump:()=>evaluate('JSON.stringify([ALL,RAWTEXT,V.tasks,taskIssues,route.view])'),
    path:()=>evaluate("V.board_paths.tasks.get('t-0043')")}
}

// The first retry remembers a selection from before a failed read. Navigation
// invalidates that retry. The user returns, reads again and makes a new choice.
async function test(build,linked,from,late,current,omit){
  const r=route(fixtures,from,'move')
  const a=await open(build,linked,r.initial,omit)
  const one=selector=>a.all(selector)[0]
  const button=()=>one('.task-panel button')
  const rows=()=>a.all('.task-list details')
  const status=()=>one('#task-status').textContent
  const markers=()=>a.all('.task-source').map(el=>el.textContent)
  const select=()=>{
    assert.equal(rows()[1].dataset.path,r.old)
    rows()[1].setAttribute('open','')
  }
  const prior=await a.ask()
  assert.ok(prior)
  select()
  await a.refresh(r.failed.other)
  assert.equal(one('.task-panel').dataset.restore,r.old)
  const delay=a.hold(late)
  const detached=button()
  await a.refresh(r.retry)
  assert.ok(delay.waiting&&!delay.finished)
  assert.ok(detached.disabled)
  assert.match(status(),/Reading/)
  one('nav button[data-view=files]').click()
  assert.ok(!detached.isConnected)
  assert.equal(rows().length,0)
  one('nav button[data-view=overview]').click()
  assert.match(status(),/total unavailable/)
  assert.ok(!one('.task-panel').dataset.restore)
  assert.equal(await a.ask(),null)
  await a.refresh(r.initial)
  assert.equal(rows().length,2)
  assert.ok(a.focus()===button())
  select()
  const missing={'crm/tasks/t-0042.json':r.retry['crm/tasks/t-0042.json']}
  const outcomes={same:route(fixtures,from,'owner').retry,move:r.retry,
    missing,failed:r.failed.both}
  const blocked=current==='failed'
  const latest=await a.refresh(outcomes[current])
  assert.equal(latest.rows,{same:2,move:2,missing:1,failed:0}[current])
  assert.equal(latest.parsed,latest.rows)
  assert.equal(status().includes('unavailable'),blocked)
  assert.equal(status().includes('different folder'),current==='move')
  assert.equal(status().includes('no longer'),current==='missing')
  assert.deepEqual(markers(),current==='move'?['Check source · '+r.next]:[])
  if(current==='same'){
    assert.equal(a.path(),r.old)
    assert.match(rows()[0].textContent,/Owner Review/)
    assert.ok(a.focus()===rows()[0].querySelector('summary'))
  }else assert.ok(a.focus()===button())
  const fresh=await a.ask()
  assert.equal(!!fresh,!blocked)
  // Place focus deliberately after the newest result, then watch for even a
  // transient focus request, including one to a detached element.
  const reader=rows().at(-1)?.querySelector('summary')||button()
  reader.focus()
  const panel=one('.task-panel'), before=panel.outerHTML
  const dump=a.dump(),controller=a.controller(),calls=a.calls()
  delay.release()
  await tick()
  assert.ok(delay.finished)
  assert.ok(panel===one('.task-panel'),'late render')
  assert.equal(a.calls(),calls,'late focus request')
  assert.ok(a.focus()===reader && reader.isConnected)
  assert.equal(panel.outerHTML,before)
  assert.ok(a.dump()===dump)
  assert.ok(a.controller()===controller && !controller?.signal.aborted,'late invalidation')
  assert.equal(await a.confirm(prior),null)
  if(fresh)assert.match(await a.confirm(fresh),/org-task0001\.json/)
  else {
    assert.equal(await a.ask(),null)
    assert.equal(one('.task-panel').dataset.restore,r.old)
    await a.refresh(r.initial)
    assert.equal(a.focus().parentElement.dataset.path,r.old)
    assert.ok(await a.ask())
  }
}

for(const build of Object.keys(pins))for(const linked of [false,true]){
  let count=0
  for(const from of ['crm','board'])for(const late of ['move','offline','listing'])
    for(const current of ['same','move','missing','failed']){
      await test(build,linked,from,late,current)
      count++
    }
  console.log(build,linked?'linked':'standalone',count,'late completions passed')
}

// Change the disposable script in memory only. Demonstrate that each guard
// matters and require the expected assertion, not just an arbitrary error.
for(const [mode,guard,message] of [
  ['move','if (trigger && !trigger.isConnected) return false;','late render'],
  ['listing','if (!refresh.isConnected) return;','late focus request']
]){
  await assert.rejects(test('compat',true,'crm',mode,'same',guard),
    error=>error.code==='ERR_ASSERTION'&&error.message.startsWith(message))
  console.log('control caught',message)
}
