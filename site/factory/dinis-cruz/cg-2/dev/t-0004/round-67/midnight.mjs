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
const pins={
  header:['2fa8061b8126707b','b7d544507f64096f','0bdb14e3a9b8b2a6'],
  joint:['16f0f975eb2226f7','ee25e703828f6193','1fad47fbabc73b55'],
  checked:['95fe73bc878ebed9','36d37e455690c70c','1fad47fbabc73b55']
}
const build=process.argv[2]||'checked'
const [page,script,css]=pins[build]
const root='../'+build+'/vov/'
const beforeMidnight=Date.parse('2028-02-29T23:59:00.000Z')
const afterMidnight=Date.parse('2028-03-01T00:01:00.000Z')
async function open(name,initial='normal',clock={}){
  let now=beforeMidnight
  class TestDate extends Date { static now(){return now} }
  const linked=name==='linked'
  const html=name==='team'?pinned('team.html','109f32fc6d178a05'):linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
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
      if(mode!=='lost')paths.push('manifest.json')
      return paths.map(path=>({path,size:mode==='oversize'&&path==='manifest.json'?6000000:null}))
    },
    readText:async path=>{
      if(mode==='held')await hold
      if(path==='manifest.json'){
        if(mode==='reject')throw Error('offline')
        if(mode==='blank')return ''
        if(mode==='array')return '[]'
        if(mode==='null')return 'null'
        if(mode==='syntax')return '{'
      }
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false,...clock})
      if(path.includes('/evidence/')||path.endsWith('extra.json'))return '{"label":"Evidence"}'
      if(mode==='both'||(mode==='one'&&path.includes('0042')))throw Error('offline')
      if(mode==='noOwner'&&path.includes('0042'))return JSON.stringify({...tasks[path],owner:''})
      if(mode==='bad'&&path.includes('0042'))return '{'
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      const record={...tasks[path]}
      if((clock.layout||['dated','held'].includes(mode))&&path.includes('0042'))record.next_step_due='2028-02-29'
      if(mode==='invalid')record.next_step_due='2025-02-29'
      const data=JSON.stringify(record)
      read.set(path,new TextEncoder().encode(data))
      return data
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{if(chatHold)await chatHold;const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={Date:TestDate,Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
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
    sg.loadCss=async p=>{assert.equal(p,'subvaults/crm-ui/app.css');pinned(root+'crm-ui/app.css',css)}
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(pinned(root+'crm-ui/app.js',script))
    }
    evaluate(source)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(source)
  await tick()
  if(initial!=='reject')assert.ok(window.testTurn,document.getElementById('main').textContent.slice(0,160))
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
  async function ask(due){
    const before=new Set(all('.ask-confirm'))
    response=JSON.stringify({tool:'draft_board_item',args:{title:'Synthetic review',owner:'Dev',next_step:'Check date',next_step_due:due},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.find(b=>!before.has(b))||null
  }
  async function confirm(button){
    const before=all('.ask-copy').length
    button.click()
    await tick()
    return all('.ask-copy').length>before?all('.ask-copy').at(-1).textContent:null
  }
  return {retry:async next=>{
      mode=next
      const button=all('button').find(b=>b.textContent==='Retry opening vault')
      assert.ok(button)
      button.click()
      await tick()
    },setNow:value=>{now=value},state,refresh,ask,confirm,all,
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
const {evidenceState}=await import('./team/adapter.mjs')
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

for(const name of ['standalone','linked']){
  const askApp=await open(name)
  const bad=await askApp.ask('2025-02-29')
  assert.equal(!!bad,build==='header')
  if(bad)assert.match(await askApp.confirm(bad),/2025-02-29/)
  const retry=await askApp.confirm(await askApp.ask('2028-03-02'))
  assert.match(retry,(build!=='header')?/org-task0001\.json/:/org-task0002\.json/)
  if(build==='header')continue
  for(const frozen of [false,true]){
    const app=await open(name,'dated',frozen?{generated_at:'2028-02-29T23:59:00Z'}:{})
    const stamp=()=>app.all('.task-asof').map(el=>el.textContent)
    const badge=()=>app.all('.task-list time').map(el=>el.textContent)
    function check(advanced){
      const day=advanced?'2028-03-01':'2028-02-29'
      assert.deepEqual(stamp(),['Deadline status as of '+day+' UTC.'])
      assert.deepEqual(badge(),[advanced?'Overdue · 2028-02-29':'Due 2028-02-29'])
      assert.equal(app.all('.task-head button')[0].getAttribute('aria-describedby'),'task-status')
      assert.equal(app.all('#task-status').length,1)
    }
    check(false)
    const old=await app.ask('2028-02-29')
    app.setNow(afterMidnight)
    check(false)
    const release=app.delay()
    await app.refresh('held')
    assert.deepEqual(stamp(),[])
    assert.deepEqual(badge(),[])
    assert.equal(await app.confirm(old),null)
    assert.equal(await app.ask(),null)
    release()
    await tick()
    check(!frozen)
    for(const mode of ['one','both','listing','empty','invalid','normal']){
      const stale=await app.ask('2028-03-02')
      assert.ok(stale)
      await app.refresh(mode)
      assert.deepEqual(stamp(),[])
      assert.deepEqual(badge(),[])
      assert.equal(await app.confirm(stale),null)
      if(['one','both','listing'].includes(mode)){
        assert.match(app.state().status,/unavailable/)
        assert.equal(await app.ask(),null)
      }else{
        assert.ok(await app.ask())
        if(mode==='empty')assert.match(app.state().status,/0 open tasks/)
        if(mode==='invalid')assert.equal(app.all('.task-list .warn').length,2)
      }
      await app.refresh('dated')
      check(!frozen)
    }
    console.log(build,name,frozen?'fixed':'moving','midnight, blocked reads, expiry and recovery PASS')
  }
}

// Exercise changes to the synthetic manifest without editing the fixture.
if(build!=='header')for(const name of ['standalone','linked']){
  const clock={generated_at:'2028-02-29T23:59:00Z'}
  const app=await open(name,'dated',clock)
  const time=()=>app.all('.task-list time')[0].textContent
  const invalid=['2028-02-29T23:59:00','2028-02-30T10:00:00Z','broken','2028-02-29T24:00:00Z']
  for(const stamp of invalid){
    const stale=await app.ask('2028-03-02')
    assert.ok(stale)
    clock.generated_at=stamp
    await app.refresh('dated')
    assert.equal(await app.confirm(stale),null)
    assert.equal(app.state().rows,2)
    const button=await app.ask('2028-03-02')
    assert.match(app.state().status,/Deadline status unavailable/)
    assert.doesNotMatch(app.state().status,/as of/)
    assert.equal(time(),'2028-02-29')
    assert.equal(button,null)
    assert.match(app.all('#ask-task-state')[0].textContent,/Task proposals paused/)
    clock.generated_at='2028-02-29T23:59:00-05:00'
    await app.refresh('dated')
    assert.match(app.state().status,/2028-03-01 UTC/)
    assert.equal(time(),'Overdue · 2028-02-29')
    assert.ok(await app.ask('2028-03-02'))
  }
  clock.generated_at='2028-02-29T23:59:59.999Z'
  await app.refresh('dated')
  assert.match(app.state().status,/2028-02-29 UTC/)
  assert.equal(time(),build==='checked'?'Due 2028-02-29':'Overdue · 2028-02-29')
  console.log(build,name,'synthetic clock changes and offset recovery PASS')
}

// Losing the routing manifest after an ambiguous clock must not
// turn a paused proposal into a copy for the default task folder.
for(const name of ['standalone','linked']){
  const clock={layout:'board/1',generated_at:'2028-02-29T23:59:00'}
  const checked=build==='checked'
  const draft=async view=>{
    const button=await view.ask('2028-03-02')
    if(!button)return null
    const copy=await view.confirm(button)
    assert.ok(copy)
    return copy.split('\n')[0].split('/')[0]
  }
  let defaults=0
  for(const mode of ['reject','lost','blank','null','array','oversize','syntax']){
    clock.generated_at='2028-02-29T23:59:00'
    const app=await open(name,'dated',clock)
    if(build!=='header')assert.equal(await draft(app),null)
    const state=await app.refresh(mode)
    const folder=await draft(app)
    if(checked||mode==='syntax'){
      assert.match(state.status,/unavailable/)
      assert.equal(state.rows,0)
      assert.equal(folder,null)
    }else{
      assert.equal(folder,'crm')
      defaults++
    }
    clock.generated_at='2028-02-29T23:59:00Z'
    await app.refresh('dated')
    assert.equal(await draft(app),'board')
    const prior=await app.ask('2028-03-03')
    assert.ok(prior)
    await app.refresh(mode)
    assert.equal(await app.confirm(prior),null)
    assert.equal(app.all('.ask-copy').length,0)
    await app.refresh('dated')
    assert.equal(await draft(app),'board')
  }
  console.log(build,name,'fallback suggestions',defaults,'after 7 failures')
  if(checked){
    const cold=await open(name,'reject',clock)
    assert.ok(cold.all('#ask-toggle')[0].disabled)
    await cold.retry('lost')
    assert.ok(cold.all('#ask-toggle')[0].disabled)
    await cold.retry('dated')
    assert.ok(!cold.all('#ask-toggle')[0].disabled)
    assert.equal(await draft(cold),'board')
    const legacy=await open(name,'lost')
    assert.equal(await draft(legacy),'crm')
    console.log(build,name,'cold retry, recovery and manifest-free legacy PASS')
  }
}
