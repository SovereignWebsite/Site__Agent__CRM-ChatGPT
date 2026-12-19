// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['f99e41162d7cdcda', '92f339eee9f41dc9'], 'revised': ['b645ec1d569d746a', '39f75443af2218da'], 'study': ['fb309e33f661d616', '9be88d6121fc2e2a']}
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
    const card=button.closest('.ask-proposal')
    button.click()
    await tick()
    return card?.querySelector('.ask-copy')?.textContent??null
  }
  function escape(){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    document.activeElement.dispatchEvent(event)
    assert.ok(first('#ask').hidden)
    assert.ok(document.activeElement===first('#ask-toggle'))
  }
  return {refresh,ask,confirm,status,rows,all,first,escape,card:window.testCard,
    focus:()=>document.activeElement}
}

const files=route(fixtures,'board','same').initial
// The retained record is readable but reserved for Restore. Keep the
// active count independent of the highest occupied filename.
const retained=folder=>({...files,[folder+'/tasks/org-task0001.json']:{
  ...files['crm/tasks/t-0042.json'],id:'org-task0001',
  deleted:{at:'2028-02-28T00:00:00Z',by:'Dev'}
}})
async function check(build,linked,layout,target,stored){
  const app=await open(build,linked,retained(stored),layout)
  const {first,all,ask,confirm,refresh,focus}=app
  const pr=build==='branch', drawer=build!=='revised'
  const dir=layout==='board'?'board':'crm'
  const path=i=>(pr?stored:dir)+'/tasks/org-task000'+(pr?1:i+1)+'.json'
  assert.equal(app.rows(),2)
  const toggle=first('#ask-toggle')
  toggle.click()
  await tick()
  const q=first('#ask-q')
  assert.ok(focus()===q)
  if(!pr)assert.match(first('#ask-status').textContent,/leave this device/)
  const action=await ask()
  const card=action.closest('.ask-proposal')
  assert.equal(action.textContent,drawer?'Show draft text':'Confirm')
  assert.ok(card.textContent.includes(path(1)),card.textContent.slice(0,110))
  if(drawer){
    assert.match(card.textContent,/Draft 1 · Not saved/)
    assert.match(first('.ask-steps').textContent,/copy only, nothing saved/)
  }
  if(build==='study'){
    assert.ok(!card.textContent.includes('Confirm shows text'))
    assert.ok(card.textContent.includes('Choose “Show draft text”'))
    assert.ok(first('#ask-go').previousElementSibling.classList.contains('ask-copy-choices'))
    assert.match(card.textContent,/does not save the task or reserve the ID/)
    const plain=app.card({kind:'task',words:'Unrelated operation'})
    assert.equal(plain.querySelector('.ask-confirm').textContent,'Confirm')
    assert.ok(!plain.textContent.includes('Not saved'))
  }
  let selected=card
  if(target==='review'||target==='back'){
    // The second and third copies finish in reverse order. Closing before
    // the first resolves should expose only those two ready drafts.
    const b=await ask(), c=await ask()
    assert.equal((await confirm(c)).split('\n')[0],path(3))
    assert.equal((await confirm(b)).split('\n')[0],path(2))
    const pending=confirm(action)
    first('.ask-head button').click()
    assert.equal(await pending,null)
    toggle.click()
    await tick()
    const choices=all('.ask-copy-choices button')
    assert.equal(choices.length,2)
    assert.match(choices[0].textContent,/Draft 3/)
    assert.match(choices[1].textContent,/Draft 2/)
    assert.equal(all('.ask-copy').length,2)
    choices[1].focus()
    if(target==='back'){
      choices[1].click()
      assert.ok(focus()===b.closest('.ask-proposal').querySelector('.ask-copy'))
      first('.ask-back-to-drafts').focus()
    }
  }else{
    const b=await ask()
    selected=b.closest('.ask-proposal')
    if(target==='button')b.focus()
    if(target==='question')q.focus()
    if(target==='result'||target==='copy'){
      b.focus()
      assert.equal((await confirm(b)).split('\n')[0],path(2))
      assert.ok(focus()===selected.querySelector('.ask-result'))
      if(target==='copy')selected.querySelector('.ask-copy').focus()
    }
  }
  await refresh('offline')
  assert.match(app.status(),/manifest\.json/)
  assert.equal(all('.ask-copy,.ask-review,.ask-back-to-drafts,#ask-review-copy').length,0)
  const notice=selected.querySelector('.ask-earlier')
  assert.ok(notice)
  if(['review','back','question'].includes(target))assert.ok(focus()===q,target)
  else{
    assert.ok(focus()===notice,target)
    if(drawer)assert.match(notice.textContent,/Draft 2 expired/)
  }
  app.escape()
  toggle.click()
  assert.equal(await confirm(action),null)
  assert.equal(await ask(),null)
  await refresh(layout)
  assert.equal(app.rows(),2)
  const fresh=await ask()
  const copy=await confirm(fresh)
  assert.equal(copy.split('\n')[0],path(1))
  assert.equal(JSON.parse(copy.slice(copy.indexOf('\n')+1)).title,'Synthetic review')
}
for(const build of process.argv.includes("--compare")?Object.keys(pins):["study"])for(const linked of [false,true]){
  let count=0
  for(const layout of ['legacy','board']){
    const targets=['button','result','copy','question']
    if(build!=='revised')targets.push('review','back')
    for(const target of targets)for(const stored of ['crm','board']){
      try{await check(build,linked,layout,target,stored);count++}
      catch(err){console.error({build,linked,layout,target,stored});throw err}
    }
  }
  console.log(build,linked?'linked':'standalone',count,'expiry and recovery sequences passed')
}
