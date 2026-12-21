// Node 24 and linkedom/worker. Only load the pinned local synthetic builds.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={
  dates:['9884a206b39290c8','f555d4b8b66af5d4'],
  revised:['12a40ecc398be500','d9007cdea8d0756e']
}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const files=Object.fromEntries(['crm','board'].map((folder,i)=>{
  const id='t-004'+(2+i)
  return [folder+'/tasks/'+id+'.json',{schema:'crm.task/1',id,title:'Review '+id,
    owner:'Dev',stage:'working',updated_at:'2026-12-16T09:05:00Z'}]
}))
async function open(build,linked,files){
  const root=build+'/vov/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  // Model the browser's loss of focus when a focused node is removed.
  let response
  Object.defineProperty(document,'activeElement',{get:()=>{const focus=document.testFocus;return focus?.isConnected&&!focus.disabled?focus:document.body}})
  HTMLElement.prototype.focus=function(){this.ownerDocument.testFocus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:'2028-03-01T00:00:00Z',layout:'board/1',schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  // A host that lists one level at a time.
  const folders=['crm','board']
  const topEntries=[{name:'manifest.json'},...folders.map(name=>({name,dir:true})),
    {name:'subvaults',dir:true},{name:'crm-ui-fallback',dir:true}]
  const tree=new Map([['',topEntries],['/',topEntries],...folders.map(name=>[name+'/',[]])])
  for(const dir of ['crm','board']){
    tree.set(dir+'/',[{name:'tasks',dir:true}])
    tree.set(dir+'/tasks/',Object.keys(files).filter(p=>p.startsWith(dir+'/')).map(p=>({name:p.split('/').pop()})))
  }
  const sg={app:{writable:false},vfs:{
    list:async prefix=>{
      return tree.get(prefix)
    },
    readText:async path=>{
      return JSON.stringify(path==='manifest.json'?manifest:files[path])
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={innerHeight:360,Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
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


  async function refresh(expected=2){
    first('.task-head button').click()
    await tick()
    assert.equal(rows(),expected)
  }
  async function ask(title,due){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Compare <b>offers</b>',next_step_due:due,why:'Check two dates'},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  function escape(closed=true){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    document.activeElement.dispatchEvent(event)
    assert.equal(first('#ask').hidden,closed)
    if(!closed)return
    assert.ok(document.activeElement===first('#ask-toggle'))
  }
  return {refresh,ask,status,rows,all,first,escape,
    manifest,
    focus:()=>document.activeElement}
}

import * as crm from './dates/crm/model/crm.mjs'
import {reviewDeadlines} from './review-deadlines.mjs'
import {reviewBatch} from './review-batch.mjs'

// The original open can refresh. A second, separate open
// reads a clone of the same files for the owner comparison.
function snapshot(load,manifest,tasks){
  const entries=Object.entries({'manifest.json':manifest,...tasks})
    .map(([path,value])=>({path,body:JSON.stringify(value)}))
  return {scope:'synthetic-branch',load,complete:true,entries}
}
const paths=Object.keys(files)
const bad=['2025-02-29','2028-04-31','2028-13-01','0000-01-01']
for(const build of Object.keys(pins))for(const linked of [false,true]){
  const tasks=structuredClone(files)
  const app=await open(build,linked,tasks)
  const badges=()=>app.all('.task-list summary .badge').map(node=>node.textContent)
  const times=()=>app.all('.task-list time').map(node=>node.getAttribute('datetime')).sort()
  assert.deepEqual(badges(),[])
  tasks[paths[0]].next_step_due='2028-02-29'
  tasks[paths[1]].next_step_due='2028-03-01'
  await app.refresh()
  assert.deepEqual(badges().sort(),['Due 2028-03-01','Overdue · 2028-02-29'])
  assert.deepEqual(times(),['2028-02-29','2028-03-01'])
  const opened=snapshot('first',app.manifest,tasks)
  const other=await open(build,linked,structuredClone(tasks))
  assert.deepEqual(other.all('.task-list time').map(n=>n.textContent).sort(),badges().sort())
  const fresh=snapshot('second',other.manifest,tasks)
  app.first('#ask-toggle').click()
  await tick()
  async function prepare(button){
    button.focus()
    button.click()
    await tick()
    return button.closest('.ask-proposal').querySelector('.ask-copy').textContent
  }
  let offered=0
  for(const day of bad){
    const button=await app.ask('Plan meeting',day)
    if(build==='revised'){
      assert.equal(button,null)
      continue
    }
    assert.ok(button)
    const text=await prepare(button)
    assert.equal(JSON.parse(text.slice(text.indexOf('\n')+1)).next_step_due,day)
    assert.equal(reviewBatch(crm,[text],opened,fresh).state,'no overlap · IDs unreserved')
    const review=reviewDeadlines(crm,[text],opened,fresh)
    assert.equal(review.state,'review required')
    assert.equal(review.items[0].deadline,'check due date')
    offered++
  }
  assert.equal(offered,build==='dates'?4:0)
  const good=await prepare(await app.ask('Review dates','2028-03-02'))
  const draft=JSON.parse(good.slice(good.indexOf('\n')+1))
  assert.equal(draft.id,build==='revised'?'org-task0001':'org-task0005')
  assert.equal(draft.next_step_due,'2028-03-02')
  assert.equal(reviewDeadlines(crm,[good],opened,fresh).state,'no overlap · IDs unreserved')
  const prior=await app.ask('Old draft','2028-03-03')
  prior.focus()
  app.escape()
  for(const day of bad){
    tasks[paths[0]].next_step_due=day
    delete tasks[paths[1]].next_step_due
    await app.refresh()
    assert.deepEqual(times(),[])
    assert.deepEqual(badges(),['Check due date'])
    assert.equal(app.all('.ask-copy').length,0)
    assert.ok(!prior.isConnected||prior.disabled)
    assert.equal(reviewDeadlines(crm,[good],opened,snapshot('changed',app.manifest,tasks)).items[0].snapshot,'inputs changed')
  }
  delete tasks[paths[0]].next_step_due
  tasks[paths[1]].next_step_due='2028-03-02'
  await app.refresh()
  assert.deepEqual(badges(),['Due 2028-03-02'])
  assert.deepEqual(times(),['2028-03-02'])
  console.log(build,linked?'linked':'direct','4 warnings, invalid drafts offered',offered,'next',draft.id)
}
