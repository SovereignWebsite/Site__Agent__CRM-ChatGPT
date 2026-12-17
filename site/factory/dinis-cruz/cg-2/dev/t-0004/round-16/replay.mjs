// Node 24 with linkedom/worker. Runs only the pinned local viewer copies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import {study} from './study.mjs'
import * as crm from './single/crm/model/crm.mjs'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const builds={single:['8b168da91e45e39c','c18834c2997c4a85'],combined:['a71f9a89813560b7','eb2fcf0c148af1a8']}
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
async function open(build,linked,files,modified){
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
    if(modified)js=study(js)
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
    assert.equal(evaluate('V.tasks.length'),0)
    assert.equal(evaluate('V.gone.task.length'),1)
    return {path,record}
  }
  return {ask,copy}
}
let cases=0
for(const build of Object.keys(builds))
for(const linked of [false,true])
for(const stored of ['crm','board'])
for(const current of ['crm','board']){
  const files=fixture(stored,current)
  const before=JSON.stringify(files)
  const stem=current+'/tasks/org-task000'
  for(const modified of [false,true]){
    const panel=await open(build,linked,files,modified)
    const first=await panel.ask('First draft')
    const second=await panel.ask('Second draft')
    // Both cards are outstanding. Confirm in reverse order.
    assert.equal((await panel.copy(second)).path,stem+(modified?'3':'2')+'.json')
    assert.equal((await panel.copy(first)).path,stem+'2.json')
    assert.equal(JSON.stringify(files),before)
    cases++
  }
  const panels=await Promise.all([0,1].map(()=>open(build,linked,files,true)))
  const results=await Promise.all(panels.map(async (p,i)=>p.copy(await p.ask('Independent '+i))))
  assert.equal(results[0].path,stem+'2.json')
  assert.equal(results[0].path,results[1].path)
  assert.equal(JSON.stringify(files),before)
  cases++
}
console.log(cases,'cases passed: 16 baseline collisions, 16 distinct pairs on one read, 16 independent-panel collisions')
