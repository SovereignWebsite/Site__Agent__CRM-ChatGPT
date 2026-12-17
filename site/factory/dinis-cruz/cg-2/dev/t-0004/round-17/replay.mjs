// Node 24 with linkedom/worker. Runs only the pinned local viewer copies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import * as crm from './single/crm/model/crm.mjs'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const builds={single:['a25a10566f4781aa','f578d8775ea85461'],combined:['80066c0fcd6879b2','15503a20a52f178f']}
const sha=s=>createHash('sha256').update(s).digest('hex')
function fixture(stored,current){
  const files={}
  const setLayout=layout=>files['manifest.json']=JSON.stringify({schema:'crm.vault/1',synthetic:true,
    owner:'Dev',confidential:false,layout:layout==='board'?'board/1':undefined})
  setLayout(stored)
  const id='org-task0001'
  const put=([f])=>{files[f.path]=f.text}
  put(crm.taskFile(crm.readVault(files),{id,title:'Retained task',owner:'Dev',by:'Dev',at:'2026-12-17T08:00:00Z'}))
  put(crm.deleteRecordFiles(crm.readVault(files),'task',id,{by:'Dev',at:'2026-12-17T08:01:00Z'}))
  setLayout(current)
  return files
}
async function open(build,linked,files){
  const load=(file,hash)=>{
    const s=readFileSync(build+'/out/'+file,'utf8')
    assert.ok(sha(s).startsWith(hash),file)
    return s
  }
  const html=linked?load('loader/index.html','0409f435dba4d16d'):load('crm-ui/index.html',builds[build][0])
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  HTMLElement.prototype.focus=function(){}
  HTMLElement.prototype.scrollIntoView=function(){}
  let response,lists=0
  const sg={app:{writable:false},vfs:{
    list:async()=>{lists++;return Object.keys(files).map(path=>({path}))},
    readText:async path=>files[path]
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const context={Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=s=>runInNewContext(s,context)
  function run(js){
    const hook='  return { refresh: () => { if (!panel.hidden)'
    assert.ok(js.includes(hook))
    return evaluate(js.replace(hook,'  window.testTurn=runAgent;\n'+hook))
  }
  const js=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  if(linked){
    sg.loadCss=async p=>assert.equal(p,'subvaults/crm-ui/app.css')
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(load('crm-ui/app.js',builds[build][1]))
    }
    evaluate(js)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(js)
  await tick()
  const readCount=lists
  const all=s=>[...document.querySelectorAll(s)]
  async function ask(title){
    const n=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev'},why:'Test'})
    await window.testTurn(title)
    assert.equal(all('.ask-confirm').length,n+1)
    const card=all('.ask-proposal').at(-1)
    assert.match(card.textContent,/does not save the task or reserve the ID/)
    assert.ok(card.textContent.includes(title))
    return {title,card,button:all('.ask-confirm').at(-1)}
  }
  async function copy(request){
    request.button.click()
    await tick()
    const text=request.card.querySelector('.ask-copy').textContent
    const path=text.split('\n')[0]
    const record=JSON.parse(text.slice(path.length+1))
    assert.equal(record.title,request.title)
    assert.ok(path.endsWith('/'+record.id+'.json'))
    assert.equal(lists,readCount)
    assert.equal(evaluate('V.tasks.length'),crm.readVault(files).tasks.length)
    assert.equal(evaluate('V.gone.task.length'),1)
    assert.ok(request.card.textContent.includes('Suggested ID '+record.id+'.'))
    return {path,record}
  }
  return {ask,copy}
}
import {review,sandbox} from './owner.mjs'
async function one(build,linked,files,title){
  const panel=await open(build,linked,files)
  return panel.copy(await panel.ask(title))
}
let cases=0
for(const build of Object.keys(builds))
for(const linked of [false,true])
for(const stored of ['crm','board'])
for(const current of ['crm','board']){
  const files=fixture(stored,current)
  const before=JSON.stringify(files)
  const stem=current+'/tasks/org-task000'
  const panel=await open(build,linked,files)
  const first=await panel.ask('First draft')
  const second=await panel.ask('Second draft')
  assert.equal((await panel.copy(second)).path,stem+'3.json')
  assert.equal((await panel.copy(first)).path,stem+'2.json')
  const pair=await Promise.all(['North','South'].map(title=>one(build,linked,files,title)))
  assert.ok(pair.every(d=>d.path===stem+'2.json'))
  const other=current==='crm'?'board':'crm'
  const past=fixture(stored,other)
  const stale=await one(build,linked,past,'Earlier layout')
  assert.equal(stale.record.id,pair[0].record.id)
  assert.notEqual(stale.path,pair[0].path)
  assert.equal(JSON.stringify(files),before)
  await sandbox(files,async(compete,reopen)=>{
    const old={draft:stale,receipt:review(past,stale)}
    assert.deepEqual(await compete(files,[old]),['invalid'])
    const requests=pair.map(draft=>({draft,receipt:review(files,draft)}))
    const results=await compete(files,requests)
    assert.deepEqual([...results].sort(),['created','occupied'])
    // Recover without using either writer's return value to select the winner.
    const a=await reopen()
    const id='org-task0002'
    assert.deepEqual(a.ids,[id])
    const saved=JSON.parse(a.files[stem+'2.json'])
    const winner=pair.findIndex(d=>d.record.title===saved.title)
    assert.equal(results[winner],'created')
    assert.deepEqual(saved,pair[winner].record)
    assert.deepEqual(a.files,{...files,[pair[winner].path]:JSON.stringify(saved)})
    // A path-only guard would accept the other layout and duplicate this ID.
    assert.equal(Object.hasOwn(a.files,stale.path),false)
    assert.deepEqual(await compete(a.files,[old,requests[winner]]),['occupied','occupied'])
    const lose=requests[1-winner]
    const revised=await one(build,linked,a.files,lose.draft.record.title)
    assert.equal(revised.path,stem+'3.json')
    const changed=structuredClone(revised)
    changed.record.title='Substituted title'
    const denied=[
      {draft:revised,receipt:lose.receipt},
      {draft:revised,receipt:review(files,revised)},
      {draft:changed,receipt:review(a.files,revised)}
    ]
    assert.deepEqual(await compete(a.files,denied),Array(3).fill('review again'))
    assert.deepEqual((await reopen()).files,a.files)
    const accepted={draft:revised,receipt:review(a.files,revised)}
    assert.deepEqual(await compete(a.files,[accepted]),['created'])
    const b=await reopen()
    assert.deepEqual(b.ids,[id,'org-task0003'])
    assert.deepEqual(b.files,{...a.files,[revised.path]:JSON.stringify(revised.record)})
    const [restored]=crm.restoreRecordFiles(crm.readVault(b.files),'task','org-task0001',
      {by:'Dev',at:'2026-12-17T08:03:00Z'})
    const v=crm.readVault({...b.files,[restored.path]:restored.text})
    assert.deepEqual(v.tasks.map(t=>t.title).sort(),['North','Retained task','South'])
    assert.deepEqual(restored.record.history.slice(-2).map(h=>h.change),['deleted','restored'])
  })
  console.log(build,linked?'linked':'standalone',stored,current,'PASS')
  cases++
}
console.log(cases,'cases passed')
