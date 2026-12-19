// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={
  branch:['05d34b2f7ef5c7ef','74c53c15e5f4e36d'],
  revised:['2477d936d075ce2a','6e4d740eee567697'],
  study:['01ba91d10efedcd4','d310b7d63e9ce39b']
}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
import {route} from './routes.mjs'
import {createReviewer} from './review.mjs'
async function open(build,linked,files,stamp){
  const root=build+'/vov/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  // Model the browser's loss of focus when a focused node is removed.
  let focus,response,calls=0
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this; calls++}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:stamp,schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  const sg={app:{writable:false},vfs:{
    list:async()=>[...Object.keys(files),'manifest.json'].map(path=>({path})),
    readText:async path=>{
      if(path==='manifest.json')return JSON.stringify(manifest)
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
  async function refresh(next,time){
    manifest.generated_at=time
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
  return {all,refresh,ask,confirm,
    board:()=>JSON.parse(evaluate('JSON.stringify(CRM.taskBoard(V,NOW))')),
    clock:()=>evaluate('NOW'),
    focus:()=>document.activeElement}
}

const day='2028-02-29'
const midnight='2028-03-01T00:00:00.000Z'
const start=day+'T00:00:00.000Z'
const testDates=[
  [day,start,'Due 29 Feb 2028'],
  [day,day+'T23:59:59.000Z','Due 29 Feb 2028'],
  [day,day+'T23:59:59.001Z','Due 29 Feb 2028'],
  [day,day+'T23:59:59.999Z','Due 29 Feb 2028'],
  [day,midnight,'Overdue · 29 Feb 2028'],
  ['2028-03-01',midnight,'Due 1 Mar 2028'],
  ['2028-02-30',midnight,'Check due date'],
  ['2027-02-29',midnight,'Check due date'],
  ['2028-13-01',midnight,'Check due date'],
  ['0000-01-01',midnight,'Check due date'],
  [null,midnight,undefined],
  [undefined,midnight,undefined],
  ['2028-2-9',midnight,'unavailable'],
  ['2028-02-29T12:00:00Z',midnight,'unavailable']
]

async function run(build,linked,folder){
  const r=route(fixtures,folder,'same')
  const p=r.old
  const record=r.initial[p]
  const make=due=>({...r.initial,[p]:{...record,next_step_due:due}})
  const app=await open(build,linked,make(day),start)
  const one=s=>app.all(s)[0]
  const selected=()=>one('details[data-path="'+p+'"]')
  for(const [due,time,expected] of testDates){
    const files=make(due), unchanged=JSON.stringify(files)
    const state=await app.refresh(files,time)
    assert.equal(app.clock(),Date.parse(time))
    assert.equal(JSON.stringify(files),unchanged)
    if(expected==='unavailable'){
      assert.match(state.status,/total unavailable/)
      assert.equal(state.rows,0)
      assert.equal(await app.ask(),null)
      continue
    }
    assert.equal(state.rows,2)
    const label=selected().querySelector('.task-due')
    assert.equal(label?.textContent,expected)
    if(expected?.includes('Due ')||expected?.startsWith('Overdue')){
      assert.equal(label.localName,'time')
      assert.equal(label.getAttribute('datetime'),due)
      assert.equal(app.board().find(t=>t.id===record.id).overdue,expected.startsWith('Overdue'))
    }else assert.equal(selected().querySelector('time'),null)
    if(expected==='Check due date'){
      assert.ok(!selected().querySelector('summary').textContent.includes(due))
      assert.ok(selected().querySelector('dd.task-due-warning,dd .task-due-warning').textContent.includes(due))
      assert.equal(selected().querySelector('dd:last-child').textContent,p)
      assert.equal(label.localName,'span')
    }
  }
  // The date is the only data change. Keep owner, updated_at, ID and title.
  const sameStage=due=>({...r.retry,[p]:{...r.retry[p],next_step_due:due},
    'crm/tasks/t-0042.json':{...r.retry['crm/tasks/t-0042.json'],next_step_due:'2028-03-01'}})
  // A day that cannot exist must not outrank a real deadline today.
  await app.refresh(sameStage('2028-02-30'),midnight)
  const rank=()=>app.all('.task-list details').findIndex(row=>row.dataset.path===p)
  assert.equal(rank(),build==='study'?1:0)
  assert.equal(selected().querySelector('.task-due').textContent,'Check due date')
  const prior=await app.ask()
  assert.ok(prior)
  selected().setAttribute('open','')
  await app.refresh(sameStage(day),midnight)
  assert.equal(rank(),0)
  assert.ok(app.focus()===selected().querySelector('summary'))
  assert.equal(app.all('dd .task-due-warning').length,0)
  assert.equal(await app.confirm(prior),null)
  const old=await app.ask()
  assert.ok(old)
  assert.equal(one('.task-list details').dataset.path,p)
  selected().setAttribute('open','')
  await app.refresh(sameStage('2028-03-02'),midnight)
  assert.equal(app.all('.task-list details')[1].dataset.path,p)
  assert.ok(app.focus()===selected().querySelector('summary'))
  assert.equal(selected().querySelector('.task-due').textContent,'Due 2 Mar 2028')
  assert.equal(await app.confirm(old),null)
  const fresh=await app.ask()
  assert.ok(fresh)
  assert.match(await app.confirm(fresh),/org-task0001\.json/)
  await app.refresh(r.failed.selected,midnight)
  assert.equal(app.all('.task-due,.ask-copy').length,0)
  assert.equal(await app.ask(),null)
  await app.refresh(sameStage(day),midnight)
  assert.ok(await app.ask())
  assert.equal(selected().querySelector('.task-due').textContent,'Overdue · 29 Feb 2028')

  // A host-issued revision must advance even if the task timestamp did not.
  const proposal={schema:'crm.change-proposal/1',id:record.id,owner:record.owner,
    base:record.updated_at,requester:'Design',stage:'working',reason:'Reviewed',
    next_step:'Check agenda',operation:'deadline-1'}
  const source={path:p,datasetId:'fixture',proposal,recordRevision:'r1'}
  const changed={...source,task:sameStage('2028-03-02')[p],recordRevision:'r2'}
  const gate=createReviewer({readOrigin:()=>source,readTarget:()=>changed})
  assert.equal((await gate.review(proposal)).state,'Record changed')
}
for(const build of Object.keys(pins)){
  for(const linked of [false,true])for(const folder of ['crm','board'])
    await run(build,linked,folder)
  console.log(build,testDates.length*4,'date cases, 4 order, recovery and revision sequences passed')
}
