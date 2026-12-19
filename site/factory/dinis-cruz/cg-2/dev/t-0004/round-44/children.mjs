// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['12144e5f14afb077', '6ab6527f5591000c'], 'revised': ['dd9b92a430ce5c78', '191fd560a07da9ba'], 'study': ['cb7f580e0eeb940b', '8204a2b84e09f069']}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
import {route} from './routes.mjs'
import {listingShape} from './shape.mjs'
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
  let listOverride, callsToList=[]
  const sg={app:{writable:false},vfs:{
    list:async prefix=>{
      callsToList.push(prefix)
      if (listOverride) return listOverride(prefix)
      return [...Object.keys(files),'manifest.json'].map(path=>({path}))
    },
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
  async function refresh(next,time,list){
    listOverride=list
    callsToList=[]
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
  return {all,refresh,ask,confirm,listing:()=>callsToList,
    board:()=>JSON.parse(evaluate('JSON.stringify(CRM.taskBoard(V,NOW))')),
    clock:()=>evaluate('NOW'),
    focus:()=>document.activeElement}
}

const stamp='2028-03-01T00:00:00.000Z'
const files=route(fixtures,'board','same').initial
const tree={'':[{name:'manifest.json'},{name:'crm/'},{name:'board/'}],
  'crm/':[{name:'tasks/'}],'board/':[{name:'tasks/'}],
  'crm/tasks/':[{name:'t-0042.json'}],'board/tasks/':[{name:'t-0043.json'}]}

const shapes=['name','full','absolute','leaf','relative','mixed','outside','unreadable','empty']
function listing(shape){
  return p=>tree[p]?.map(({name})=>{
    if(shape==='leaf'&&p.endsWith('tasks/'))return {path:name}
    if(shape==='relative')return {path:name}
    if(shape==='mixed'&&p==='board/tasks/')return {path:name}
    if(shape==='outside'&&p==='board/tasks/')return {path:'crm/tasks/t-0042.json'}
    if(shape==='full')return {path:p+name}
    if(shape==='absolute')return {path:'/'+p+name}
    return {name}
  })
}

async function run(build,linked){
  const fixed=build==='study'
  const app=await open(build,linked,files,stamp)
  const read=async shape=>{
    const input=shape==='unreadable'?{...files,'board/tasks/t-0043.json':null}:files
    const list=shape==='empty'?()=>[{name:'manifest.json'}]:listing(shape)
    return app.refresh(input,stamp,list)
  }
  const failures=[]
  for(const shape of shapes){
    const old=await app.ask()
    assert.ok(old)
    const state=await read(shape)
    const blocked=shape==='unreadable'||(fixed?shape==='outside':shape==='relative')
    const rows=blocked||shape==='empty'||(!fixed&&shape==='leaf')?0:
      !fixed&&['mixed','outside'].includes(shape)?1:2
    assert.equal(state.status.includes('unavailable'),blocked,shape)
    assert.equal(state.rows,rows,shape)
    if(!blocked)assert.equal(state.parsed,rows,shape)
    assert.equal(await app.confirm(old),null,shape)
    const next=await app.ask()
    assert.equal(!!next,!blocked,shape)
    if(next){
      const copy=await app.confirm(next)
      assert.ok(copy,shape)
      if(rows<2&&shape!=='empty')failures.push(shape)
    }
    // A changed listing representation must not keep an old card alive.
    assert.equal((await read('name')).rows,2)
    assert.equal(app.all('.ask-copy').length,0)
  }
  assert.deepEqual(failures,fixed?[]:['leaf','mixed','outside'])
  console.log(build,linked?'linked':'direct',shapes.length,'shapes, copies on incomplete data:',failures.length)

  // A new task is only visible via a relative path in the opposite folder.
  // The same-timestamp edit case exercises the text comparison separately.
  for(const mode of ['taken','edited','unchanged']){
    const live=structuredClone(files)
    const app=await open(build,linked,live,stamp)
    let after=false
    const list=p=>{
      const entries=listing('name')(p)
      if(after&&p==='board/tasks/'){
        if(mode==='taken')entries.push({path:'org-task0001.json'})
        else entries[0]={path:'t-0043.json'}
      }
      return entries
    }
    assert.equal((await app.refresh(live,stamp,list)).rows,2)
    const button=await app.ask()
    assert.equal(button.closest('.ask-proposal').querySelector('.ask-brief code').textContent,'crm/tasks/org-task0001.json')
    after=true
    if(mode==='taken'){
      live['board/tasks/org-task0001.json']={...live['crm/tasks/t-0042.json'],id:'org-task0001'}
    }
    if(mode==='edited')live['board/tasks/t-0043.json'].next_step='New step, same timestamp'
    const snapshot=JSON.stringify(live)
    const copy=await app.confirm(button)
    const allowed=fixed?mode==='unchanged':mode==='taken'
    assert.equal(!!copy,allowed,mode)
    if(fixed&&mode!=='unchanged')assert.match(app.all('.ask-proposal .ask-earlier').at(-1).textContent,mode==='taken'?/ID is now in use/:/manifest changed/)
    if(!allowed)assert.equal(app.all('.ask-copy').length,0)
    assert.equal(JSON.stringify(live),snapshot)
    const retry=await app.refresh(live,stamp,p=>{
      const entries=listing('name')(p)
      if(mode==='taken'&&p==='board/tasks/')entries.push({name:'org-task0001.json'})
      return entries
    })
    assert.equal(retry.rows,mode==='taken'?3:2)
    const fresh=await app.confirm(await app.ask())
    assert.equal(fresh.split('\n')[0],mode==='taken'?'crm/tasks/org-task0002.json':'crm/tasks/org-task0001.json')
    console.log(mode,copy?'shown':'blocked','retry passed')
  }
}

const before=JSON.stringify(files)
for(const build of process.argv.includes('--compare')?Object.keys(pins):['revised','study']){
  for(const linked of [false,true])await run(build,linked)
}
assert.equal(JSON.stringify(files),before)

// The diagnostic is independent from the viewer. It never decides whether
// a draft can be copied. A missing listing must not count as a valid zero.
for(const [shape,key] of [['leaf','leaf'],['name','name'],['relative','leaf'],['full','full'],['absolute','full'],['outside','other']]){
  const result=await listingShape(listing(shape))
  assert.equal(result.status,'one level at root')
  assert.equal(result.calls,3)
  assert.equal(result[key],shape==='outside'?1:2)
}
const recursive=await listingShape(async p=>{
  if(!p)throw Error('try alternate root')
  return Object.keys(files).map(path=>({path}))
})
assert.equal(recursive.calls,2)
assert.equal(recursive.recursive,2)
for(const value of [null,[{}],undefined]){
  assert.equal((await listingShape(async()=>value)).status,'unavailable')
}
const failed=await listingShape(async()=>{throw Error('synthetic-host-detail')})
assert.equal(failed.status,'unavailable')
assert.ok(!JSON.stringify(failed).includes('synthetic-host-detail'))
console.log('11 aggregate diagnostic cases passed')
