// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
function pinned(name,sha){
  const s=readFileSync(name,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(sha),name)
  return s
}
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
const tasks=Object.fromEntries(Object.entries(fixtures).filter(([p])=>p.startsWith('crm/tasks/')))
import {delayCopy,study} from './study.mjs'
const pins={candidate:['2aba2c6e759c6b77','0808b1bbb3a00102'],combined:['d349bab9f30e7af4','469da770c14b821e']}
async function open(build,name,fixed){
  const initial='normal'
  const root=build+'/out/'
  const [page,script]=pins[build]
  const linked=name==='linked'
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):
    pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode=initial,response
  let moves=0,scrolls=0
  Object.defineProperty(document,'activeElement',{get:()=>focus})
  HTMLElement.prototype.focus=function(){focus=this;moves++}
  HTMLElement.prototype.scrollIntoView=function(){scrolls++}
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      const paths=Object.keys(tasks)
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      paths.push('manifest.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,confidential:false})
      if(mode==='one'&&path.includes('0042'))throw Error('offline')
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      return JSON.stringify(tasks[path])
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
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  const wait=Promise.withResolvers()
  let started=0
  window.delayed=async value=>{started++;if(started===1)await wait.promise;return value}
  function run(js){
    if(fixed)js=study(js)
    return evaluate(delayCopy(js))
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
  async function refresh(next){
    mode=next
    const button=document.querySelector('.task-panel button')
    button.focus()
    button.click()
    await tick()
  }
  async function ask(title='Synthetic review'){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title,owner:'Dev'},why:'Test'})
    document.getElementById('ask-agent').checked=true
    document.getElementById('ask-q').value=title
    document.querySelector('.ask-form').dispatchEvent(new CustomEvent('submit',{cancelable:true}))
    await tick()
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  async function confirm(button){
    const before=all('.ask-copy').length
    button.click()
    await tick()
    return all('.ask-copy').length>before?all('.ask-copy').at(-1).textContent:null
  }
  const toggle=document.getElementById('ask-toggle')
  const panel=document.getElementById('ask')
  async function show(){ toggle.click(); await tick(); assert.equal(panel.hidden,false) }
  function escape(){
    const event=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    event.key='Escape'
    focus.dispatchEvent(event)
    assert.equal(panel.hidden,true)
    assert.equal(focus,toggle)
  }
  await show()
  const button=await ask('Old draft')
  assert.ok(button)
  button.focus()
  button.click()
  await tick()
  assert.equal(started,1)
  assert.equal(focus,all('.ask-result')[0])
  assert.match(focus.textContent,/Preparing/)
  return {all,show,escape,refresh,ask,confirm,
    close(){all('.ask-head button')[0].click();assert.equal(panel.hidden,true);toggle.focus()},
    move(){toggle.focus()},
    async finish(fail){
      const before=[focus,moves,scrolls]
      if(fail)wait.reject(Error('Late test error'))
      else wait.resolve()
      await tick()
      assert.equal(focus,before[0])
      assert.equal(moves,before[1])
      if(focus!==all('.ask-result')[0])assert.equal(scrolls,before[2])
    }}
}
let count=0
for(const build of Object.keys(pins))
for(const name of ['standalone','linked'])
for(const fixed of [false,true]){
  let resurfaced=0,expired=0
  for(const fail of [false,true])
  for(const mode of ['stay','move','escape','close','reopen','refresh','partial','escape-refresh']){
    const app=await open(build,name,fixed)
    const dismiss=['escape','close','reopen','escape-refresh'].includes(mode)
    const renew=['refresh','partial','escape-refresh'].includes(mode)
    if(mode==='move')app.move()
    if(mode==='close')app.close()
    else if(dismiss)app.escape()
    if(mode==='reopen'){
      await app.show()
      const fresh=await app.ask('Fresh draft')
      assert.match(await app.confirm(fresh),/Fresh draft/)
    }
    if(renew){
      await app.refresh(mode==='partial'?'one':'changed')
      assert.equal(app.all('.ask-proposal .ask-earlier').length,1)
    }
    await app.finish(fail)
    if(dismiss&&mode!=='reopen')await app.show()
    const oldText=app.all('.ask-copy').some(e=>e.textContent.includes('Old draft'))
    const oldError=app.all('.ask-result').some(e=>e.textContent.includes('Late test error'))
    const visible=!renew&&!(fixed&&dismiss)
    assert.equal(oldText,visible&&!fail,mode)
    assert.equal(oldError,visible&&fail,mode)
    if(dismiss&&(oldText||oldError))resurfaced++
    if(mode==='stay'&&!fail){
      app.escape()
      await app.show()
      assert.ok(app.all('.ask-copy').some(e=>e.textContent.includes('Old draft')))
    }
    if(mode==='reopen')assert.ok(app.all('.ask-copy').some(e=>e.textContent.includes('Fresh draft')))
    if(renew){
      expired++
      assert.equal(app.all('.ask-proposal .ask-earlier').length,1)
      assert.equal(app.all('.ask-copy').length,0)
      if(mode==='partial'){
        assert.equal(await app.ask(),null)
        await app.refresh('changed')
      }
      assert.match(await app.confirm(await app.ask('New read')),/org-task0002.json/)
    }
    count++
  }
  console.log(build,name,fixed?'study':'PR','late after close',resurfaced,'expired cleanly',expired)
}
console.log(count,'checks passed')
