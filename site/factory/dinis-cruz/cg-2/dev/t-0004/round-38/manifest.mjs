// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['0c353db89f7c86b3', '8d7f9c3e11fffc8d'], 'revised': ['37cddd737806425e', '2772f3f45f6b5c7d'], 'study': ['a3b8bd1b0fc8939c', '9adf21500bf5cae5']}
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
  let focus,response,calls=0
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this; calls++}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:'2028-03-01T00:00:00Z',layout:'board/1',schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  let reads=0
  const sg={app:{writable:false},vfs:{
    list:async ()=>{
      const entries=Object.keys(files).map(path=>({path}))
      if(mode!=='absent')entries.push({path:'manifest.json',size:mode==='large'?5242881:160})
      return entries
    },
    readText:async path=>{
      if(path==='manifest.json'){
        reads++
        if(mode==='offline')throw Error('synthetic-host-detail')
        if(mode==='large'||mode==='absent')throw Error('unexpected manifest read')
        if(mode==='legacy')return JSON.stringify({...manifest,layout:undefined})
        const replies={empty:'',nullText:'null',nullRead:null,array:'[]',scalar:'42',bad:'{'}
        return Object.hasOwn(replies,mode)?replies[mode]:JSON.stringify(manifest)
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
  const all=s=>[...document.querySelectorAll(s)]
  const first=s=>document.querySelector(s)
  const status=()=>first('#task-status')?.textContent||''
  const rows=()=>all('.task-list summary').length
  const retry=()=>all('button').find(b=>b.textContent==='Retry opening vault')
  const hidden=()=>first('#ask-toggle').hidden
  async function refresh(next){
    mode=next
    reads=0
    focus=null
    const button=retry()||first('.task-panel button')
    button.click()
    await tick()
    assert.equal(reads,['large','absent'].includes(mode)?0:1)
    assert.ok(!document.body.textContent.includes('synthetic-host-detail'))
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
  return {refresh,ask,confirm,status,rows,retry,hidden,first,
    focus:()=>document.activeElement}
}

const files=route(fixtures,'board','same').initial
const selected='details[data-path="board/tasks/t-0043.json"]'
async function checkPath(app,folder){
  const button=await app.ask()
  assert.ok(button)
  const copy=await app.confirm(button)
  assert.equal(copy.split('\n')[0],folder+'/tasks/org-task0001.json')
}
async function run(build,linked){
  const modes=['offline','nullRead','empty','nullText','array','scalar','large','bad','legacy','absent','board']
  let wrong=0
  for(const mode of modes){
    const control=['legacy','board'].includes(mode)
    const blocked=!control&&(build==='study'||mode==='bad')
    const app=await open(build,linked,files,'board')
    assert.equal(app.rows(),2)
    const prior=await app.ask()
    assert.ok(prior)
    app.first(selected).setAttribute('open','')
    await app.refresh(mode)
    assert.equal(app.status().includes('total unavailable'),blocked,mode)
    assert.equal(app.rows(),blocked?0:2,mode)
    assert.equal(await app.confirm(prior),null,mode)
    if(blocked){
      assert.equal(await app.ask(),null)
      assert.equal(app.focus(),app.first('.task-panel button'))
    }else{
      await checkPath(app,mode==='board'?'board':'crm')
      app.first(selected).setAttribute('open','')
      if(!control)wrong++
    }
    await app.refresh('board')
    assert.equal(app.rows(),2)
    assert.ok(app.focus()===app.first(selected+' summary'),mode)
    await checkPath(app,'board')
  }
  assert.equal(wrong,build==='study'?0:8)
  // Unlisted on first open is a legitimate legacy case. Once board
  // layout has been observed, a later omission must not change the path.
  const legacy=await open(build,linked,files,'absent')
  await checkPath(legacy,'crm')
  await legacy.refresh('board')
  await checkPath(legacy,'board')
  await legacy.refresh('absent')
  if(build==='study'){
    assert.equal(await legacy.ask(),null)
    await legacy.refresh('absent')
    assert.equal(await legacy.ask(),null)
  }else await checkPath(legacy,'crm')
  await legacy.refresh('board')
  await checkPath(legacy,'board')
  // First-open failure uses the viewer's own retry. No remote provider.
  for(const mode of ['offline','bad','large','array']){
    const app=await open(build,linked,files,mode)
    if(build==='study'||mode==='bad'){
      assert.ok(app.retry())
      assert.ok(app.hidden())
      await app.refresh(mode)
      assert.ok(app.hidden())
      assert.ok(app.focus()===app.retry())
      await app.refresh('board')
      assert.ok(!app.retry())
      assert.ok(!app.hidden())
      assert.ok(app.focus()===app.first('nav [aria-current="page"]'))
      await checkPath(app,'board')
    }else{
      assert.equal(app.rows(),2)
      await checkPath(app,'crm')
    }
  }
  console.log(build,linked?'linked':'standalone',modes.length,'refresh cases,',wrong,'wrong folders, 4 startup cases passed')
}
for(const build of Object.keys(pins))for(const linked of [false,true])await run(build,linked)
