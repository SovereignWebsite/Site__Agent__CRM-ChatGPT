// Node 24 and linkedom/worker. Only load the pinned local synthetic builds.
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const pins={
  trial:['807f76d02ca00a6c','c24a23fef3380cce'],
  latest14:['a52126518807926c','bcf4626028f37517'],
  anchored:['50801aa73444e59f','8d8806f5daa57876']
}
function pinned(path,prefix){
  const s=readFileSync(path,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(prefix),path)
  return s
}
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
const files=Object.fromEntries(['crm','board'].map((folder,i)=>{
  const id='t-004'+(2+i)
  return [folder+'/tasks/'+id+'.json',{schema:'crm.task/1',id,title:'Review '+id,
    owner:'Dev',stage:'working',updated_at:'2026-12-16T09:05:00Z'}]
}))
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
  const folders=['crm','board']
  const topEntries=[{name:'manifest.json'},...folders.map(name=>({name,dir:true})),
    {name:'subvaults',dir:true},{name:'crm-ui-fallback',dir:true}]
  const tree=new Map([['',topEntries],['/',topEntries],...folders.map(name=>[name+'/',[]])])
  for(const dir of ['crm','board']){
    tree.set(dir+'/',[{name:'tasks',dir:true}])
    tree.set(dir+'/tasks/',Object.keys(files).filter(p=>p.startsWith(dir+'/')).map(p=>({name:p.split('/').pop()})))
  }
  let pending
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
  const ctx={innerHeight:360,Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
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


  async function refresh(expected=2){
    first('.task-head button').click()
    await tick()
    assert.equal(rows(),expected)
  }
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev',next_step:'Compare <b>offers</b>',next_step_due:'2028-03-02',why:'Check two dates'},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  function escape(closed=true){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    document.activeElement.dispatchEvent(event)
    assert.equal(first('#ask').hidden,closed)
    if(!closed)return
    assert.ok(document.activeElement===first('#ask-toggle'))
  }
  return {refresh,ask,status,rows,all,first,escape,
    lists,reads,tree,manifest,
    hold(prefix,reject){
      let release
      pending={prefix,reject,wait:new Promise(r=>release=r)}
      return release
    },
    focus:()=>document.activeElement}
}

// Explicit layout inputs. No CSS or browser scroll anchoring is simulated.
// A copy above the decision adds 200 px. Expiring a card removes 140 px.
function geometry(app,note,mode){
  const panel=app.first('#ask')
  panel.scrollTop=600
  panel.getBoundingClientRect=()=>({top:20,bottom:340})
  note.getBoundingClientRect=()=>{
    const top=(mode.startsWith('away')?400:180)+600-panel.scrollTop+
      200*app.all('.ask-copy').length-140*app.all('.ask-proposal .ask-earlier').length
    return {top,bottom:top+40}
  }
  return ()=>note.getBoundingClientRect().top
}

const builds=process.argv.slice(2)
for(const build of builds.length?builds:Object.keys(pins))for(const linked of [false,true]){
  const totals={}
  for(const order of [[0,1],[1,0]])for(const mode of [
    'stable','away','question','changed','missing','unreadable','collision','reject','close','refresh','away-change','question-change'
  ]){
    const local=structuredClone(files)
    const app=await open(build,linked,local)
    const {first,all,tree,focus,lists,reads}=app
    const folder='board/tasks/'
    const entry=tree.get(folder)[0]
    entry.blob_id='marker-a'
    await app.refresh()
    first('#ask-toggle').click()
    await tick()
    const buttons=[]
    for(const title of ['First','Second','Third'])buttons.push(await app.ask(title))
    assert.ok(buttons.every(Boolean))
    const cards=buttons.map(b=>b.closest('.ask-proposal'))
    const release=[]
    for(const i of [0,1]){
      release.push(app.hold(folder,mode==='reject'&&i===order[1]))
      buttons[i].focus()
      buttons[i].click()
      await tick()
      assert.equal(lists.at(-1),folder)
      assert.ok(cards[i].querySelector('.ask-check-stop'))
    }
    const later=buttons[2].nextElementSibling
    const count=[lists.length,reads.length]
    later.focus()
    later.click()
    assert.deepEqual([lists.length,reads.length],count)
    const note=cards[2].querySelector('.ask-result')
    assert.ok(focus()===note)
    const pos=geometry(app,note,mode)
    if(mode.startsWith('question'))first('#ask-q').focus()
    const [a,b]=order
    release[a]()
    await tick()
    const copy=cards[a].querySelector('.ask-copy')
    assert.equal(copy.textContent.split('\n')[0],'board/tasks/org-task000'+(a+1)+'.json')
    assert.equal(all('.ask-copy').length,1)
    assert.equal(pos(),mode.startsWith('question')?380:mode.startsWith('away')?600:180)
    if(mode==='changed'||mode.endsWith('-change'))entry.blob_id='marker-b'
    if(mode==='missing')delete entry.blob_id
    if(mode==='unreadable')delete local[folder+'t-0043.json']
    if(mode==='collision'){
      const id='org-task000'+(b+1)
      tree.get(folder).push({name:id+'.json'})
      local[folder+id+'.json']={...files[folder+'t-0043.json'],id,title:'Taken'}
    }
    if(mode==='close')app.escape()
    if(mode==='refresh')await app.refresh()
    const before=JSON.stringify(local)
    release[b]()
    await tick()
    await tick()
    assert.equal(JSON.stringify(local),before)
    assert.ok(note.isConnected)
    assert.match(note.textContent,/Draft 3 dismissed.*Third.*Nothing was saved/)
    const stable=['stable','question','away'].includes(mode)
    assert.equal(all('.ask-copy').length,stable?2:mode==='close'?1:0)
    if(stable)assert.equal(cards[b].querySelector('.ask-copy').textContent.split('\n')[0],'board/tasks/org-task000'+(b+1)+'.json')
    else if(mode!=='close'){
      assert.equal(all('.ask-proposal .ask-earlier').length,2)
      if(mode!=='refresh'){
        assert.match(app.status(),/unavailable/)
        assert.equal(await app.ask(),null)
      }
    }
    const expected=mode==='away'?800:mode==='question'?580:
      mode==='away-change'?120:mode==='question-change'?-100:
      stable||mode==='close'?180:build==='trial'?40:-300
    assert.equal(pos(),expected,build+' '+mode)
    if(mode!=='close'){
      assert.ok(focus()===(mode.startsWith('question')?first('#ask-q'):note))
      app.escape()
    }
    assert.ok(focus()===first('#ask-toggle'))
    totals[mode]=(totals[mode]||[]).concat(pos())
  }
  console.log(build,linked?'linked':'direct',JSON.stringify(totals))
}
