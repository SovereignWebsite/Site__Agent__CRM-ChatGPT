// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={'branch': ['724276c984378761', 'df347cc3337bc5c6'], 'revised': ['59209e72d515ba7a', '15cf6699b1b3e551'], 'study': ['c8734d53ff18ddf5', 'f1e4fe3fd288827f']}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
import {route} from './routes.mjs'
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
  const folders=['crm','board',...Array.from({length:32},(_,i)=>'archive-'+i)]
  const topEntries=[{name:'manifest.json'},...folders.map(name=>({name,dir:true})),
    {name:'subvaults',dir:true},{name:'crm-ui-fallback',dir:true}]
  const tree=new Map([['',topEntries],['/',topEntries],...folders.map(name=>[name+'/',[]])])
  for(const dir of ['crm','board']){
    tree.set(dir+'/',[{name:'tasks',dir:true}])
    tree.set(dir+'/tasks/',Object.keys(files).filter(p=>p.startsWith(dir+'/')).map(p=>({name:p.split('/').pop()})))
  }
  let pending, fault
  const lists=[], reads=[]
  const sg={app:{writable:false},vfs:{
    list:async prefix=>{
      lists.push(prefix)
      if(pending?.prefix===prefix){
        const held=pending
        pending=null
        await held.wait
        if(held.reject)throw Error('synthetic-host-detail')
      }
      if(fault===prefix)return null
      return tree.get(prefix)
    },
    readText:async path=>{
      reads.push(path)
      return JSON.stringify(path==='manifest.json'?manifest:files[path])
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


  async function refresh(){
    first('.task-panel button').click()
    await tick()
    assert.equal(rows(),2)
  }
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Compare <b>offers</b>',next_step_due:'2028-03-02',why:'Check two dates'},why:'Test'})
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
  return {refresh,ask,confirm,status,rows,all,first,escape,
    lists,reads,tree,
    fail(prefix){fault=prefix},
    hold(prefix,reject){
      let release
      pending={prefix,reject,wait:new Promise(r=>release=r)}
      return release
    },
    focus:()=>document.activeElement}
}

const files=route(fixtures,'board','same').initial

const prefixes=['','crm/','crm/tasks/','board/','board/tasks/',
  ...Array.from({length:32},(_,i)=>'archive-'+i+'/')]
const inputs=[...Object.keys(files),'manifest.json'].sort()
async function start(build,linked){
  const app=await open(build,linked,files)
  assert.deepEqual(app.lists,prefixes)
  assert.deepEqual([...app.reads].sort(),inputs)
  assert.equal(app.rows(),2)
  app.first('#ask-toggle').click()
  await tick()
  return app
}

async function cancel(build,linked,action,prefix,reject){
  const app=await start(build,linked)
  const {lists,reads,all,first}=app
  const old=await app.ask()
  const release=app.hold(prefix,reject)
  old.focus()
  old.click()
  await tick()
  assert.equal(lists.at(-1),prefix)
  assert.equal(all('.ask-copy').length,0)
  const stop=first('.ask-check-stop')
  stop.focus()
  assert.match(first('.ask-check-progress').textContent,/Listing/)
  let retry
  if(action==='stop'){
    stop.click()
    assert.equal(app.focus(),old)
    assert.equal(old.disabled,false)
    retry=old
  }else if(action==='escape'){
    app.escape()
    first('#ask-toggle').click()
    await tick()
    retry=await app.ask('Independent')
  }else{
    await app.refresh()
    retry=await app.ask('Fresh')
  }
  assert.equal(all('.ask-check-stop').length,0)
  const before=lists.length
  const copy=await app.confirm(retry)
  assert.match(copy,/^board\/tasks\/org-task\d+\.json/)
  assert.deepEqual(lists.slice(before),prefixes)
  const count=lists.length, readCount=reads.length
  release()
  await tick()
  // Only the old request is pending at release. Distinguish fallback
  // after a rejected root from a successful one-level directory walk.
  const rest=reject?['/',...prefixes.slice(1)]:prefixes.slice(prefixes.indexOf(prefix)+1)
  assert.deepEqual(lists.slice(count),build==='study'?[]:rest)
  assert.equal(reads.length,readCount)
  assert.equal(all('.ask-copy').length,1)
  assert.equal(first('.ask-copy').textContent,copy)
  assert.equal(app.rows(),2)
  assert.ok(!first('body').textContent.includes('synthetic-host-detail'))
  return lists.length-count
}

async function active(build,linked,test){
  const app=await start(build,linked)
  const button=await app.ask()
  const release=app.hold('',test==='fallback')
  if(test==='incomplete')app.fail('board/tasks/')
  if(test==='taken')app.tree.get('crm/tasks/').push({name:'org-task0001.json'})
  button.focus()
  button.click()
  await tick()
  assert.equal(app.all('.ask-copy').length,0)
  release()
  await tick()
  if(test==='incomplete'||test==='taken'){
    assert.equal(app.rows(),0)
    assert.equal(app.all('.ask-copy').length,0)
    assert.match(app.status(),/unavailable/)
    assert.equal(app.reads.length,3)
    app.fail(null)
    if(test==='taken')app.tree.get('crm/tasks/').pop()
    await app.refresh()
    assert.ok(await app.confirm(await app.ask()))
  }else{
    const expected=test==='fallback'?['','/',...prefixes.slice(1)]:prefixes
    assert.deepEqual(app.lists.slice(prefixes.length),expected)
    assert.deepEqual(app.reads.slice(3).sort(),inputs)
    assert.match(app.first('.ask-copy').textContent,/^board\/tasks\/org-task0001\.json/)
  }
}
const before=JSON.stringify(files)
for(const build of process.argv.includes('--compare')?Object.keys(pins):['revised','study']){
  for(const linked of [false,true]){
    for(const action of ['stop','escape','refresh']){
      const calls=[]
      for(const [prefix,reject] of [['',false],['crm/',false],['crm/tasks/',false],['',true]]){
        calls.push(await cancel(build,linked,action,prefix,reject))
      }
      console.log(build,linked?'linked':'direct',action,'extra list calls',calls.join(', '))
    }
    for(const test of ['normal','fallback','taken','incomplete'])await active(build,linked,test)
    assert.equal(JSON.stringify(files),before)
    console.log('4 active controls passed')
  }
}
