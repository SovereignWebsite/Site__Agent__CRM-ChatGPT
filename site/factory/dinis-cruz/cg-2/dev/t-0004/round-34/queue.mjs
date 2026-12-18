// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={
  queue:['0b7fefbbef3edf4c','8e2349c1240da27f'],
  branch:['bd6464fa1c49a22f','76f475d529b77d85'],
  compact:['942ae4bee0eea006','4940cc8fd6da23ea']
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
import {hold} from './hold.mjs'
async function open(build,linked,files,observe){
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
  const manifest={schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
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
  const bar=document.querySelector('nav')
  let height=115,resize
  Object.defineProperty(bar,'offsetHeight',{get:()=>height})
  if(observe)ctx.ResizeObserver=class {
    constructor(fn){this.fn=fn}
    observe(el){if(el===bar)resize=this.fn}
  }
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
  async function refresh(next,sections){
    manifest.sections=sections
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
    setHeight(n){height=n},
    sizes(){

      assert.equal(typeof resize==='function',observe)
      for(const size of [65,115,120,121,215,265,0,115]){
        height=size
        resize?.()
        assert.equal(bar.hasAttribute('data-compact'),observe&&size>0&&size<=120)
      }
    },focus:()=>document.activeElement,calls:()=>calls,
    hold:mode=>hold(sg.vfs,mode),controller:()=>evaluate('taskLoad'),
    view:()=>evaluate('route.view'),
    path:()=>evaluate("V.board_paths.tasks.get('t-0043')")}
}


const controls={
  files:'nav button[data-view=files]',people:'nav button[data-view=people]',
  admin:'nav a.admin-link',card:'.grid button.stat:last-child',
  gone:'nav button[data-view=decisions]',ask:'#ask-toggle',body:null
}
const reordered=JSON.parse(readFileSync('labels.json','utf8'))
async function check(build,linked,observe,mode,key){
  const r=route(fixtures,'crm',mode==='same'?'same':'move')
  const admin={'admin/index.html':'synthetic'}
  const app=await open(build,linked,{...r.initial,...admin},observe)
  const first=sel=>app.all(sel)[0]
  const stale=await app.ask()
  assert.ok(stale)
  app.all('.task-list details')[1].setAttribute('open','')
  const gate=app.hold(mode==='same'?'move':mode)
  const before=await app.refresh({...r.retry,...admin},reordered)
  assert.ok(gate.waiting&&!gate.finished)
  assert.match(before.status,/Reading/)
  const active=controls[key]&&first(controls[key])
  if(active)active.focus()
  app.setHeight(265)
  const calls=app.calls()
  gate.release()
  await tick()
  assert.ok(gate.finished)
  const blocked=['listing','offline'].includes(mode)
  assert.equal(app.all('.task-list details').length,blocked?0:2)
  const status=first('#task-status').textContent
  assert.equal(status.includes('total unavailable'),blocked)
  const richer=build!=='compact'
  const moved=richer&&mode==='move'
  assert.equal(app.all('.task-source').length,Number(moved))
  assert.equal(status.includes('different folder'),moved)
  if(moved)assert.equal(first('.task-source').textContent,'Check source · '+r.next)
  const ids=app.all('.task-identity').map(node=>node.textContent)
  assert.deepEqual(ids,richer&&!blocked?
    ['t-0043 · Owner Dev · Waiting on Design','t-0042 · Owner Design · Waiting on Dev']:[])
  if(mode==='move')assert.equal(app.path(),r.next)
  assert.equal(first('nav').hasAttribute('data-compact'),observe&&mode==='listing')
  if(mode!=='listing'){
    assert.equal(first('nav button').dataset.view,'people')
    assert.equal(app.all(controls.gone).length,0)
    assert.equal(app.all('nav button').length,8)
    for(const [i,el] of app.all('nav button').entries())
      assert.ok(el.textContent.startsWith(reordered[i].title))
  }
  const rebuilt=key!=='body'&&key!=='ask'&&mode!=='listing'
  if(active)assert.equal(active.isConnected,!rebuilt)
  const queue=mode==='same'?first('.task-list summary'):first('.task-panel button')
  const target=key==='body'?queue:key==='gone'&&rebuilt?
    first('nav button[data-view=overview]'):first(controls[key])
  assert.ok(target)
  const retained=app.focus()===target
  assert.ok(retained)
  app.sizes()
  assert.ok(app.focus()===target)
  assert.equal(app.calls()-calls,rebuilt||key==='body'?1:0)
  assert.equal(app.view(),'overview')
  assert.equal(await app.confirm(stale),null)
  const draft=await app.ask()
  assert.equal(!!draft,!blocked)
  if(draft)assert.match(await app.confirm(draft),/org-task0001\.json/)
  if(['files','people','card'].includes(key)){
    target.click()
    assert.equal(app.view(),key==='people'?'people':'files')
  }
  return retained
}
for(const build of Object.keys(pins))for(const linked of [false,true])for(const observe of [true,false]){
  let lost=0,tests=0
  for(const mode of ['same','move','offline','listing'])for(const key of Object.keys(controls)){
    try{
      if(!await check(build,linked,observe,mode,key))lost++
      tests++
    }catch(error){
      console.error({build,linked,observe,mode,key})
      throw error
    }
  }
  console.log(build,linked?'linked':'standalone',observe?'observer':'no observer',tests,'cases',lost,'focus mismatches')
}
