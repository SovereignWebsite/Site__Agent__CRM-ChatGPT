// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['ff258a8ee32563ed', 'cedf31debbf0f960'], 'revised': ['810be8d86131a54a', '6bb32c5f347bee0f'], 'study': ['730aad7ed99f584f', 'dbe6e2926bbe27b2']}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
import {route} from './routes.mjs'
async function open(build,linked,files,mode){
  const root=build+'/vov/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  // Model the browser's loss of focus when a focused node is removed.
  let focus,response
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected&&!focus.disabled?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:'2028-03-01T00:00:00Z',layout:'board/1',schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  let reads=0, lists=0, paths=[], hold, wave
  const sg={app:{writable:false},vfs:{
    list:async ()=>{
      lists++
      if(mode==='noList')return null
      const entries=[...Object.keys(files),'manifest.json'].map(path=>({path}))
      if(mode==='large')entries[0].size=5242881
      return mode==='reverse'?entries.reverse():entries
    },
    readText:async path=>{
      paths.push(path)
      if(wave){
        const {test,gate}=wave
        if(test==='refresh'||path===b)await gate
        if(path===a&&test==='edit')return JSON.stringify({...files[path],title:'Changed'})
        if(path===a&&test==='offline')throw Error('synthetic-host-detail')
      }
      if(hold&&path.endsWith('t-0042.json')){
        const wait=hold
        hold=null
        await wait
        throw Error('late failure')
      }
      if(path==='manifest.json'){
        reads++
        if(mode==='offline')throw Error('synthetic-host-detail')
        return JSON.stringify(mode==='legacy'?{...manifest,layout:undefined}:manifest)
      }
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
    return evaluate(js.replace(hook,'  window.testTurn=runAgent; \n'+hook))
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
  const all=s=>[...document.querySelectorAll(s)]
  const first=s=>document.querySelector(s)
  const status=()=>first('#task-status')?.textContent||''
  const rows=()=>all('.task-list summary').length


  async function refresh(next){
    mode=next
    reads=0

    const button=first('.task-panel button')
    button.click()
    await tick()
    assert.equal(reads,1)
    assert.ok(!document.body.textContent.includes('synthetic-host-detail'))
  }
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Compare <b>offers</b>',next_step_due:'2028-03-02',why:'Check two dates'},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  async function confirm(button){
    const card=button.closest('.ask-proposal')
    button.click()
    await tick()
    return card?.querySelector('.ask-copy')?.textContent??null
  }
  function escape(){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    document.activeElement.dispatchEvent(event)
    assert.ok(first('#ask').hidden)
    assert.ok(document.activeElement===first('#ask-toggle'))
  }
  return {refresh,ask,confirm,status,rows,all,first,escape,
    change(next){mode=next;lists=0;paths=[]},
    counts(){return {lists,paths}},
    stopHoldingNewReads(){wave=null},
    holdWave(test){
      let resolve
      wave={test,gate:new Promise(r=>resolve=r)}
      return ()=>{wave=null;resolve()}
    },
    delay(){let release;hold=new Promise(r=>release=r);return release},
    focus:()=>document.activeElement}
}

const files=route(fixtures,'board','same').initial
const a='crm/tasks/t-0042.json', b='board/tasks/t-0043.json'
const cases=['same','reverse','attachment','unrelated','taken','retained','otherFolder',
  'moved','removed','sameTimestamp','layout','offline','missingTask','large','noList']
async function trial(build,linked,name){
  const live=structuredClone(files)
  const app=await open(build,linked,live,'board')
  const {first,ask,confirm,all}=app
  first('#ask-toggle').click()
  await tick()
  const earlier=await ask()
  const path=i=>'board/tasks/org-task000'+(build==='branch'?1:i)+'.json'
  assert.equal((await confirm(earlier)).split('\n')[0],path(1))
  const action=await ask('Review <pilot>')
  const card=action.closest('.ask-proposal')
  const preview=card.querySelector('.ask-brief')
  assert.equal(preview.querySelector('h3').textContent,'Review <pilot>')
  assert.ok(!preview.querySelector('b,pilot'))
  assert.match(preview.textContent,/Check two dates/)
  assert.equal(preview.querySelector('code').textContent,path(2))
  const id=path(2).split('/').pop().slice(0,-5)
  const other='crm/tasks/'+id+'.json'
  const record={...live[a],id,title:'Another task'}
  if(name==='taken')live[path(2)]=record
  if(name==='retained')live[path(2)]={...record,deleted:{by:'Dev',at:'2028-03-01T00:00:00Z'}}
  if(name==='otherFolder')live[other]=record
  if(name==='moved'){live['crm/tasks/t-0043.json']=live[b];delete live[b]}
  if(name==='removed')delete live[a]
  if(name==='sameTimestamp')live[a].next_step='Revised without changing updated_at'
  if(name==='missingTask')live[b]=null
  if(name==='attachment')live[a.slice(0,-5)+'/note.json']={note:'Added evidence'}
  if(name==='unrelated')live['people/sample/person.json']={name:'Example'}
  const before=JSON.stringify(live)
  app.change(name==='layout'?'legacy':name)
  action.focus()
  const copy=await confirm(action)
  const control=['same','reverse','attachment','unrelated'].includes(name)
  assert.equal(JSON.stringify(live),before)
  const {lists,paths}=app.counts()
  assert.equal(lists,1)
  assert.ok(paths.every(p=>[a,b,'manifest.json'].includes(p)))
  if(control)assert.deepEqual([...paths].sort(),[a,b,'manifest.json'].sort())
  if(!control){
    assert.equal(copy,null)
    assert.equal(all('.ask-copy').length,0)
    assert.equal(app.rows(),0)
    assert.match(app.status(),/unavailable/)
    assert.ok(app.focus()===card.querySelector('.ask-earlier'))
    assert.equal(await ask(),null)
    app.escape()
    first('#ask-toggle').click()
    // A failed read can recover. A newly occupied ID stays occupied.
    if(name==='missingTask')live[b]=files[b]
    await app.refresh(name==='layout'?'legacy':'board')
    assert.equal(await confirm(action),null)
    const fresh=await confirm(await ask())
    if(build==='branch'&&['taken','retained','otherFolder'].includes(name)){
      if(name==='retained')assert.equal(fresh,null)
      else assert.equal(fresh.split('\n')[0],'board/tasks/org-task0002.json')
      return 0
    }
    const expected=['taken','retained','otherFolder'].includes(name)?path(3):
      name==='layout'?'crm/tasks/org-task0001.json':path(1)
    assert.equal(fresh.split('\n')[0],expected)
  }else{
    assert.equal(copy.split('\n')[0],path(2))
    const task=JSON.parse(copy.slice(copy.indexOf('\n')+1))
    assert.equal(task.title,'Review <pilot>')
    assert.equal(task.next_step,'Compare <b>offers</b>')
    assert.equal(task.next_step_due,preview.querySelector('time').getAttribute('datetime'))
  }
  return !control&&!!copy?1:0
}
async function overlap(build,linked){
  const app=await open(build,linked,files,'board')
  app.first('#ask-toggle').click()
  await tick()
  const old=await app.ask()
  const release=app.delay()
  old.click()
  await tick()
  assert.equal(app.all('.ask-copy').length,0)
  await app.refresh('legacy')
  const fresh=await app.ask()
  release()
  await tick()
  assert.equal(app.rows(),2)
  assert.equal(app.all('.ask-copy').length,0)
  assert.equal((await app.confirm(fresh)).split('\n')[0],'crm/tasks/org-task0001.json')
}
// Hold one of the first eight reads, or the whole first wave. Measure
// scheduling separately from elapsed time. No network or real timers.
async function pressure(build,linked,test){
  const live=structuredClone(files)
  for(let i=0;i<126;i++){
    const id='t-'+(1000+i)
    live['crm/tasks/'+id+'.json']={...live[a],id,title:'Example '+i}
  }
  const app=await open(build,linked,live,'board')
  assert.equal(app.rows(),128)
  app.first('#ask-toggle').click()
  await tick()
  const first=await app.ask()
  assert.ok(await app.confirm(first))
  const second=await app.ask()
  const card=second.closest('.ask-proposal')
  const trialFiles=JSON.stringify(live)
  app.change('board')
  const {paths}=app.counts()
  const release=app.holdWave(test)
  second.focus()
  second.click()
  await tick()
  const early=build==='study'
  assert.equal(app.counts().lists,1)
  const copies=()=>app.all('.ask-copy').length
  if(test==='refresh'){
    assert.equal(paths.length,8)
    app.stopHoldingNewReads()
    app.change('board')
    await app.refresh('board')
    assert.equal(copies(),0)
    const count=app.counts().paths.length
    assert.equal(count,129)
    release()
    await tick()
    const extra=app.counts().paths.length-count
    assert.equal(extra,early?0:121)
    assert.equal(app.rows(),128)
    assert.equal(copies(),0)
    assert.ok(await app.confirm(await app.ask()))
    console.log('old reads after refresh',extra)
  }else{
    const bad=test!=='same'
    const expired=bad&&early
    assert.equal(copies(),expired?0:1)
    assert.equal(app.rows(),expired?0:128)
    assert.equal(paths.length,expired?8:129)
    if(expired){
      assert.match(app.status(),/unavailable/)
      app.stopHoldingNewReads()
    }else{
      release()
      await tick()
      assert.equal(copies(),bad?0:2)
      assert.equal(app.rows(),bad?0:128)
    }
    assert.equal(paths.length,expired?8:129)
    if(bad){
      assert.ok(!app.first('body').textContent.includes('synthetic-host-detail'))
      assert.equal(app.focus(),card.querySelector('.ask-earlier'))
      app.change('board')
      app.first('.ask-review-tasks').click()
      assert.equal(app.focus(),app.first('.task-head button'))
      await app.refresh('board')
      assert.equal(app.rows(),128)
      app.first('#ask-toggle').click()
      await tick()
      assert.ok(await app.confirm(await app.ask()))
    }
    if(expired){
      const copy=app.first('.ask-copy').textContent
      assert.equal(app.counts().paths.length,258)
      release()
      await tick()
      assert.equal(app.counts().paths.length,258)
      assert.equal(copies(),1)
      assert.equal(app.first('.ask-copy').textContent,copy)
      assert.equal(app.rows(),128)
    }
    console.log(test,paths.length,'check reads, expired before release',expired)
  }
  assert.equal(JSON.stringify(live),trialFiles)
}
for(const build of process.argv.includes('--compare')?Object.keys(pins):['revised','study'])for(const linked of [false,true]){
  console.log(build,linked?'linked':'standalone')
  let stale=0
  for(const name of cases){
    try{stale+=await trial(build,linked,name)}
    catch(error){console.error(build,linked,name);throw error}
  }
  assert.equal(stale,0)
  await overlap(build,linked)
  for(const test of ['edit','offline','same','refresh'])await pressure(build,linked,test)
  console.log(build,linked?'linked':'standalone',cases.length,'cases',stale,'stale or unverified copies')
}
