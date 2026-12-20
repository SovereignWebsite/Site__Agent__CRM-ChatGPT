// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['a7559d51c3dec5f8', '15a3864adad62215'], 'revised': ['1d3f90f2309c4612', '7fd7787812bc38f1'], 'study': ['d4235de2d971d14e', '77fa68779acc9de0']}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const fixtures=existsSync('data.json') ? JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files : null
import {mkdtempSync, writeFileSync, mkdirSync, rmSync} from 'node:fs'
import {join,dirname} from 'node:path'
pinned('dev/crm/model/crm.mjs','6f343c097e281434')
pinned('adapter.mjs','0db4a3b9853eed50')
pinned('board.mjs','c8585d626da31b9e')
pinned('review.mjs','f5c3b40e4e2a6bcf')
const {createReviewer}=await import('./review.mjs')
const crm=await import('./dev/crm/model/crm.mjs')
const {verify}=await import('./adapter.mjs')
const {applyReviewed}=await import('./reviewed.mjs')
pinned('study/crm/model/crm.mjs','028c6113c4301a4b')
const patched=await import('./study/crm/model/crm.mjs')
async function open(build,linked,files,stamp){
  const root=build+'/vov/'
  const [page,script]=pins[build]
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  // Model the browser's loss of focus when a focused node is removed.
  let focus,response
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:stamp,schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  let reads=0
  const sg={app:{writable:false},vfs:{
    list:async prefix=>{
      return [...Object.keys(files),'manifest.json'].map(path=>({path}))
    },
    readText:async path=>{
      reads++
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
  return {all,refresh,ask,confirm,state,reads:()=>reads,
    context:()=>JSON.stringify(window.__crmView),focus:()=>document.activeElement}
}

const stamp='2026-12-19T12:00:00Z'
const id='t-0043'
const base=fixtures ? fixtures['crm/tasks/'+id+'.json'] :
  {schema:'crm.task/1',id,title:'Synthetic check',stage:'waiting',owner:'Dev',
   next_step:'Review schedule',updated_at:'2026-12-16T09:05:00Z'}
assert.equal(base.id,id)
console.log(fixtures?'Pinned team fixture':'Standalone synthetic fixture')
const marker='synthetic-marker'
const extra={api_key:marker,apiKey:marker,refresh_token:marker,label:'Keep this field'}
const fields={...base,waiting_on:'Design',refs:['evidence/agenda.md'],done_when:{kind:'mark_done'},
  history:[{stage:base.stage,at:base.updated_at,by:'<b>annotation</b>',token:marker,extra:[extra]}]}
const initial={...fields,created_at:base.updated_at,extension:{review:'Keep',order:[2,1]},rank:0,flag:false,unused:null}
const expectedHidden={api_key:'[hidden]',apiKey:'[hidden]',refresh_token:'[hidden]',label:extra.label}

function preview(app,path){
  const row=app.all('details[data-path="'+path+'"]')[0]
  assert.ok(row)
  row.setAttribute('open','')
  const button=row.querySelector('.task-record button')
  const reads=app.reads(), context=app.context()
  button.click()
  const pre=row.querySelector('.task-record pre')
  assert.ok(pre&&app.focus()===pre)
  assert.equal(pre.querySelector('b'),null)
  assert.equal(app.reads(),reads)
  assert.equal(app.context(),context)
  const shown=JSON.parse(pre.textContent)
  assert.equal(shown.history[0].token,'[hidden]')
  assert.deepEqual(shown.history[0].extra[0],expectedHidden)
  assert.equal(pre.textContent.includes(marker),false)
  assert.equal(shown.history[0].by,'<b>annotation</b>')
  assert.match(row.querySelector('.task-record .note').textContent,/Filtered JSON/)
  return shown
}

async function replay(build,linked,dir){
  const root=mkdtempSync('task-study-')
  const path=dir+'/tasks/'+id+'.json'
  const file=join(root,path)
  const read=()=>JSON.parse(readFileSync(file,'utf8'))
  const reopen=()=>crm.readVault({[path]:readFileSync(file,'utf8')})
  const writer=build==='study'?patched:crm
  try{
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file,JSON.stringify(initial),{flag:'wx'})
    const live={[path]:read()}
    // Round-trip the normal Tool output in a separate synthetic tree.
    const [candidate]=writer.taskFile(reopen(),{...initial,next_step:'Check the revised slot',at:initial.updated_at,by:'Dev'})
    assert.equal(candidate.path,path)
    const control=join(root,'tool',path)
    mkdirSync(dirname(control),{recursive:true})
    writeFileSync(control,candidate.text,{flag:'wx'})
    const loaded=crm.readVault({[path]:readFileSync(control,'utf8')}).tasks[0]
    assert.deepEqual(loaded,candidate.record)
    assert.equal(loaded.next_step,'Check the revised slot')
    const extensions=['extension','rank','flag','unused']
    assert.equal(loaded.updated_at,initial.updated_at)
    assert.deepEqual(Object.keys(initial).filter(k=>!Object.hasOwn(loaded,k)),build==='study'?[]:extensions)
    if(build==='study')for(const k of extensions)assert.deepEqual(loaded[k],initial[k])
    const trial=await open(build,linked,{[path]:initial},stamp)
    const changes=()=>trial.all('.task-changes dt, .task-changes dd').map(n=>n.textContent)
    preview(trial,path)
    await trial.refresh({[path]:loaded})
    const removed=build==='study'?[]:['Removed','4 other fields']
    assert.deepEqual(changes(),[...removed,'Changed','Next step'])
    preview(trial,path)
    const reordered=Object.fromEntries(Object.entries(loaded).reverse())
    await trial.refresh({[path]:reordered})
    assert.deepEqual(changes(),[])
    preview(trial,path)
    await trial.refresh({[path]:{...loaded,refs:['two','one'],customFlag:false}})
    assert.deepEqual(changes(),['Changed','References','Added','1 other field'])
    preview(trial,path)
    await trial.refresh({[path]:{...loaded,refs:['one','two'],customFlag:false}})
    assert.deepEqual(changes(),['Changed','References'])
    for(const key of ['owner','waiting_on','history','refs','done_when'])
      assert.deepEqual(candidate.record[key],initial[key])
    const app=await open(build,linked,live,stamp)
    assert.equal(app.state().rows,1)
    const old=await app.ask()
    const p={schema:'crm.change-proposal/1',id,owner:initial.owner,requester:'Design',
      base:initial.updated_at,stage:initial.stage,next_step:candidate.record.next_step,
      reason:'Check the revised slot',operation:'op-sample'}
    // Two JSON documents can display identically after filtering. Use the
    // original bytes for fixture revisions, never the rendered source.
    const original=readFileSync(file,'utf8')
    const revision=text=>createHash('sha256').update(text).digest('hex')
    const origin={path,datasetId:'orchard',proposal:structuredClone(p),recordRevision:revision(original)}
    const reviewer=createReviewer({readOrigin:async()=>origin,readTarget:async()=>{
      const text=readFileSync(file,'utf8')
      return {path,datasetId:'orchard',task:JSON.parse(text),recordRevision:revision(text)}
    }})
    assert.equal((await reviewer.review(p)).ready,true)
    const concurrent=read()
    concurrent.history[0].extra[0].api_key='second-synthetic-marker'
    writeFileSync(file,JSON.stringify(concurrent))
    assert.equal(read().updated_at,initial.updated_at)
    assert.equal((await reviewer.review(p)).state,'Record changed')
    const shown=preview(app,path)
    live[path]=read()
    await app.refresh(live)
    assert.match(app.all('.task-revision')[0].textContent,/Source file changed/)
    assert.deepEqual(app.all('.task-changes dd').map(n=>n.textContent),['History'])
    assert.deepEqual(preview(app,path),shown)
    await app.refresh(live)
    assert.match(app.all('.task-revision')[0].textContent,/Source file unchanged/)
    assert.equal(await app.confirm(old),null)
    // Restore the original fixture to test an independent accepted change.
    writeFileSync(file,original)
    assert.equal((await reviewer.review(p)).ready,true)
    live[path]=read()
    await app.refresh(live)
    const pending=await app.ask()
    // Single-process fixture only. No claim of host atomicity.
    let writes=0
    const store={actor:p.owner,writable:true,
      latest:async()=>{
        const version=readFileSync(file,'utf8')
        return {datasetId:origin.datasetId,path,record:JSON.parse(version),version,recordRevision:revision(version)}
      },
      compareAndSwap:async (key,version,result)=>{
        if(key!==id||version!==readFileSync(file,'utf8'))return false
        assert.deepEqual(crm.checkTask(reopen(),result),[])
        writeFileSync(file,JSON.stringify(result,null,2)+'\n')
        writes++
        return true
      }}
    // A writer wins after the last read but before this simulated save.
    await assert.rejects(applyReviewed({...store,latest:async()=>{
      const snapshot=await store.latest()
      writeFileSync(file,JSON.stringify(concurrent))
      return snapshot
    }},origin,p,stamp),/concurrent update/)
    assert.deepEqual(read(),concurrent)
    await assert.rejects(applyReviewed(store,origin,p,stamp),/Record changed/)
    assert.equal(writes,0)
    writeFileSync(file,original)
    assert.equal((await reviewer.review(p)).ready,true)
    assert.equal(await applyReviewed(store,origin,p,stamp),'pending verification')
    assert.equal(await applyReviewed(store,origin,p,stamp),'already recorded')
    await assert.rejects(applyReviewed(store,origin,{...p,operation:'op-stale'},stamp),/Proposal mismatch/)
    assert.equal(writes,1)
    assert.equal(await verify(async()=>reopen().tasks[0],p),'recorded in pulled history')
    const current=read()
    assert.deepEqual(reopen().tasks[0],current)
    assert.deepEqual(current.extension,initial.extension)
    assert.equal(current.next_step,p.next_step)
    assert.equal(current.history.length,2)
    assert.equal(current.history[0].extra[0].api_key,marker)
    live[path]=current
    const before=preview(app,path)
    assert.equal(before.next_step,initial.next_step)
    assert.deepEqual(before.extension,initial.extension)
    assert.equal(await app.confirm(pending),null)
    assert.equal(app.all('.task-record pre').length,0)
    assert.equal((await app.refresh(live)).rows,1)
    const after=preview(app,path)
    assert.equal(after.next_step,p.next_step)
    assert.deepEqual(after.history.at(-1).proposal,p)
    assert.deepEqual(after.extension,initial.extension)
    assert.deepEqual(read(),current)
    assert.deepEqual(live[path],current)
    // A historical receipt and a missing row say nothing about completion.
    // Retry a failed read of the selected task, including errors on a sibling.
    const other=(dir==='crm'?'board':'crm')+'/tasks/'+id+'.json'
    const sibling=dir+'/tasks/t-0044.json'
    const done={...current,stage:'done'}
    const parked={...current,stage:'parked'}
    const deleted={...done,deleted:{by:current.owner,at:stamp}}
    for(const [files,expected] of [
      [{[path]:done},/marked done/],
      [{[path]:parked},/is parked/],
      [{[path]:deleted},/marked deleted/],
      [{},/was not listed/],
      [{[other]:done},/different folder/],
      [{[other]:current},/different folder/]
    ]){
      const app=await open(build,linked,{[path]:current},stamp)
      const notice=()=>app.all('.task-outcome').map(n=>n.textContent)
      const noSource=()=>assert.equal(app.all('.task-record pre').length,0)
      const draft=await app.ask()
      assert.ok(draft)
      preview(app,path)
      for(const bad of [{[path]:null},{[path]:done,[sibling]:null},{[path]:done,[other]:parked}]){
        const failed=await app.refresh(bad)
        assert.match(failed.status,/total unavailable/i)
        assert.deepEqual(notice(),[])
        noSource()
        assert.equal(await app.ask(),null)
      }
      const recovered=await app.refresh(files)
      assert.doesNotMatch(recovered.status,/total unavailable/i)
      assert.match(recovered.status,expected)
      if(files[path]!==done)assert.doesNotMatch(recovered.status,/marked done/)
      assert.equal(app.focus(),app.all('.task-panel button')[0])
      noSource()
      assert.equal(await app.confirm(draft),null)
      assert.equal((await app.refresh({[path]:current})).rows,1)
      assert.deepEqual(notice(),[])
      assert.deepEqual(app.all('.task-revision'),[])
    }
    console.log(build,linked?'linked':'direct',dir,'Tool extension retained:',Object.hasOwn(loaded,'extension'),'revision, retry and six outcomes passed')
  }finally{rmSync(root,{recursive:true,force:true})}
}
for(const build of process.argv.includes('--compare')?Object.keys(pins):['revised','study'])
  for(const linked of [false,true])for(const dir of ['crm','board'])await replay(build,linked,dir)
