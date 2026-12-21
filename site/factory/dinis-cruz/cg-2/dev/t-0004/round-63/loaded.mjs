// Node 24 and linkedom/worker. Only load the pinned local synthetic builds.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={
  ask17:['74775d6b04760a82','e833a15eb079c820'],
  anchored:['50801aa73444e59f','8d8806f5daa57876']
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
  let focus,response
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected&&!focus.disabled?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:'2028-03-01T00:00:00Z',layout:'board/1',schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  // A host that lists one level at a time. Only two task files contain data.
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
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Compare <b>offers</b>',next_step_due:'2028-03-02',why:'Check two dates'},why:'Test'})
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

import * as crm from './dev/crm/model/crm.mjs'
import {reviewCopy} from './review-copy.mjs'

// The open viewer receives an immutable copy. A second, separate open
// receives the later state. The viewer cannot consult the second host.
function snapshot(load,manifest,tasks){
  const entries=Object.entries({'manifest.json':manifest,...tasks})
    .map(([path,value])=>({path,body:JSON.stringify(value)}))
  return {scope:'synthetic-branch',load,complete:true,entries}
}
const builds=process.argv.slice(2)
for(const build of builds.length?builds:Object.keys(pins))for(const linked of [false,true]){
  const outcomes=[]
  for(const dir of ['board','crm'])for(const deleted of [false,true]){
    const app=await open(build,linked,structuredClone(files))
    const {first,focus,rows,all}=app
    const original=snapshot('view',app.manifest,files)
    assert.equal(rows(),2)
    first('#ask-toggle').click()
    await tick()
    const stale=await app.ask('Check dates')
    const id='org-task0001',path=dir+'/tasks/'+id+'.json'
    const external=structuredClone(files)
    external[path]={...files['crm/tasks/t-0042.json'],title:'Separate decision',id}
    if(deleted)external[path].deleted={by:'Dev',at:'2026-12-16T10:00:00Z'}
    await app.refresh()
    assert.equal(rows(),2)
    assert.equal(all('.ask-copy').length,0)
    assert.ok(!stale.isConnected||stale.disabled)
    const button=await app.ask('Check another date')
    button.focus()
    button.click()
    await tick()
    const box=first('.ask-copy')
    const text=box.textContent
    assert.equal(text.split('\n')[0],'board/tasks/org-task0001.json')
    assert.ok(button.closest('.ask-proposal').contains(focus()))
    if(build==='ask17'){
      assert.match(focus().textContent,/not reserved.*active and deleted tasks in a fresh copy/)
      assert.equal(box.getAttribute('tabindex'),'0')
      assert.equal(box.getAttribute('aria-label'),'Task path and draft JSON')
    }
    app.escape()
    first('#ask-toggle').click()
    await tick()
    const later=(await app.ask('Leave this one')).nextElementSibling
    later.focus()
    later.click()
    await tick()
    assert.equal(all('.ask-copy').length,1)
    assert.equal(box.textContent,text)
    app.escape()
    const reopened=await open(build,linked,external)
    assert.equal(reopened.rows(),deleted?2:3)
    const fresh=snapshot('reopened',reopened.manifest,external)
    assert.equal(reviewCopy(crm,text,original,original),'independent load required')
    const decision=reviewCopy(crm,text,original,fresh)
    assert.equal(decision,deleted?'restorable ID':'occupied ID')
    outcomes.push(decision)
    reopened.first('#ask-toggle').click()
    await tick()
    const next=await reopened.ask('Check another date')
    next.focus()
    next.click()
    await tick()
    assert.match(reopened.first('.ask-copy').textContent,/^board\/tasks\/org-task0002\.json/)
  }
  console.log(build,linked?'linked':'direct',outcomes)
}
