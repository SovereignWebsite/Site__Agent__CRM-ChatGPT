// Node 24 with linkedom/worker. Runs only the pinned local viewer copies.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import * as crm from './single/crm/model/crm.mjs'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const builds={single:['65e8246e7c46c873','e47ea0adbaf2f3e1'],combined:['1a2274a731d1a120','cafe14712d458a84']}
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
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Select two dates'},why:'Test'})
    await window.testTurn(title)
    assert.equal(all('.ask-confirm').length,n+1)
    const card=all('.ask-proposal').at(-1)
    assert.match(card.textContent,/does not save the task or reserve the ID/)
    assert.ok(card.textContent.includes('Check the ID in crm/tasks and board/tasks.'))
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
async function one(build,linked,files,title){
  const panel=await open(build,linked,files)
  return panel.copy(await panel.ask(title))
}
export {fixture,one,builds}
