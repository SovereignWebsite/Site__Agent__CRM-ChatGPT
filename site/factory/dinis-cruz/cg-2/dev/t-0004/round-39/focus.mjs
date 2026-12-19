// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['6d0d90868a17d32c', 'ea2eca5bed2062af'], 'revised': ['1346c4ef901bc7a3', '85c794932cc1e122'], 'study': ['b645ec1d569d746a', '39f75443af2218da']}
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
  let focus,response
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected&&!focus.disabled?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const manifest={generated_at:'2028-03-01T00:00:00Z',layout:'board/1',schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false}
  let reads=0
  const sg={app:{writable:false},vfs:{
    list:async ()=>{
      return [...Object.keys(files),'manifest.json'].map(path=>({path}))
    },
    readText:async path=>{
      if(path==='manifest.json'){
        reads++
        if(mode==='offline')throw Error('synthetic-host-detail')
        return JSON.stringify(mode==='legacy'?{...manifest,layout:undefined}:manifest)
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
    return evaluate(js.replace(hook,'  window.testTurn=runAgent; window.testCard=proposalBlock;\n'+hook))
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


  async function refresh(next){
    mode=next
    reads=0
    focus=null
    const button=first('.task-panel button')
    button.click()
    await tick()
    assert.equal(reads,1)
    assert.ok(!document.body.textContent.includes('synthetic-host-detail'))
  }
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev'},why:'Test'})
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
  return {refresh,ask,confirm,status,rows,all,first,card:window.testCard,
    focus:()=>document.activeElement}
}

const files=route(fixtures,'board','same').initial
// The earlier suite tests native Tab. Here we verify the requested focus,
// tab stops and exact copy values, including expiry during confirmation.
function checkCopy(card,path,enhanced){
  const copy=card.querySelector('.ask-copy')
  assert.ok(copy)
  const [line,...body]=copy.textContent.split('\n')
  assert.equal(line,path)
  const record=JSON.parse(body.join('\n'))
  assert.equal(record.id,path.split('/').pop().slice(0,-5))
  assert.equal(record.title,'Synthetic review')
  assert.equal(record.owner,'Dev')
  if(enhanced){
    assert.match(card.querySelector('.ask-result').textContent,/Task not saved/)
    assert.equal(copy.getAttribute('tabindex'),'0')
    assert.equal(copy.getAttribute('role'),'region')
    assert.match(copy.getAttribute('aria-label'),/Draft .* · Synthetic review$/)
  }else{
    assert.match(card.textContent,/Not written/)
    assert.ok(!copy.hasAttribute('tabindex'))
  }
  return copy.getAttribute('aria-label')
}
async function check(build,linked,layout){
  const enhanced=build!=='revised'
  const dir=layout==='board'?'board':'crm'
  const path=n=>dir+'/tasks/org-task000'+n+'.json'
  const app=await open(build,linked,files,layout)
  app.first('#ask').hidden=false
  // No host revision signal on these synthetic cards. They must not
  // acquire a numbered vault label or consume a draft number.
  for(const kind of build==='branch'?[]:['task','note']){
    const plain=app.card({kind,words:'Example'})
    assert.ok(!plain.querySelector('.ask-result'))
    plain.querySelector('.quiet').click()
    assert.match(plain.textContent,/Left as it was/)
  }
  const q=app.first('#ask-q')
  const cardOf=b=>b.closest('.ask-proposal')
  const expectFocus=card=>{
    const result=card.querySelector('.ask-result')
    assert.equal(!!result,enhanced)
    if(enhanced){
      assert.equal(result.getAttribute('tabindex'),'-1')
      assert.ok(app.focus()===result)
    }else assert.equal(app.focus().localName,'body')
  }
  const initial=await app.ask()
  const first=cardOf(initial)
  initial.focus()
  await app.confirm(initial)
  expectFocus(first)
  const label=checkCopy(first,path(1),enhanced)
  if(enhanced)assert.match(label,/Draft 1 · Synthetic review$/)
  const second=await app.ask()
  second.focus()
  const pending=app.confirm(second)
  q.focus()
  await pending
  assert.ok(app.focus()===q)
  const label2=checkCopy(cardOf(second),path(build==='branch'?1:2),enhanced)
  if(enhanced)assert.notEqual(label,label2)
  const later=cardOf(await app.ask()).querySelector('.quiet')
  later.focus()
  later.click()
  expectFocus(cardOf(later))
  assert.match(cardOf(later).textContent,/Left as it was/)
  assert.equal(app.all('.ask-copy').length,2)
  const stale=await app.ask()
  stale.focus()
  const inFlight=app.confirm(stale)
  await app.refresh('offline')
  assert.equal(await inFlight,null)
  assert.equal(app.all('.ask-copy').length,0)
  assert.equal(app.all('.ask-proposal .ask-earlier').length,4)
  assert.match(app.status(),/manifest\.json/)
  assert.match(app.first('#ask-task-state').textContent,/verify the draft folder/)
  assert.equal(await app.ask(),null)
  await app.refresh(layout)
  assert.equal(await app.confirm(stale),null)
  assert.equal(app.rows(),2)
  const fresh=await app.ask()
  fresh.focus()
  await app.confirm(fresh)
  expectFocus(cardOf(fresh))
  checkCopy(cardOf(fresh),path(1),enhanced)
  if(build==='study'){
    const long=await app.ask('A'.repeat(39)+' 🌿'.repeat(10))
    await app.confirm(long)
    const label=cardOf(long).querySelector('.ask-copy').getAttribute('aria-label')
    const title=label.split(' · ').at(-1)
    assert.equal(Array.from(title).length,42)
    assert.ok(title.endsWith('…')&&title.isWellFormed())
  }
}
for(const build of Object.keys(pins))for(const linked of [false,true]){
  for(const layout of ['legacy','board'])await check(build,linked,layout)
  console.log(build,linked?'linked':'standalone','both layouts, expiry and retry passed',
    build==='revised'?'(expected missing focus targets)':'(focus and labels present)')
}
