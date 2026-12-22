// Chromium, synthetic SG host, no external traffic. Run only with trusted local builds.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const tasks=require('./retry-fixture.cjs')()
const pins={
  minimal:['1a076808389f8490','ad363c0e3efcfbcc','63af3ae35394dd71'],
  annotated:['dcb71a775a38d09d','820b9068e2183abf','63af3ae35394dd71'],
  history:['698927d58bec19fc','e43d22a89eb86ddc','1113723eef2fd42d'],
  joint:['c99d91e6b1c5831f','3aa34049c65af25d','1113723eef2fd42d'],
}
function read(path,sha){
  const s=readFileSync(path,'utf8')
  assert.equal(createHash('sha256').update(s).digest('hex').slice(0,16),sha)
  return s
}
async function session(browser,build,width,linked,mode){
  const root=build+'/vov/',ui=root+'crm-ui/'
  const [html,script,style]=pins[build]
  const path=linked?root+'loader/index.html':ui+'index.html'
  read(path,linked?'0409f435dba4d16d':html)
  const url=pathToFileURL(path).href
  const p=await browser.newPage({viewport:{width,height:width===320?568:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await p.addInitScript(({tasks,js,css,mode})=>{
    const gate=new Promise(resolve=>{window.release=resolve})
    const draft={tool:'draft_board_item',args:{title:'Check dates',owner:'Dev',next_step:'Choose dates'},why:'Test'}
    window.calls=[]
    window.copies=[]
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{window.copies.push(value)}}})
    window.round=0
    window.sg={app:{writable:false},vfs:{
      list:async()=>{
        window.round++
        if(window.round===3)tasks['crm/tasks/org-task0001.json']={...tasks['crm/tasks/t-0042.json'],id:'org-task0001'}
        return ['manifest.json',...Object.keys(tasks)].map(path=>({path}))
      },
      readText:async path=>{
        if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'})
        if(window.round===2&&(mode==='recover'||path.includes('0042')))throw Error('offline')
        return JSON.stringify(tasks[path])
      }
    },llm:{
      available:async()=>({ok:true}),models:async()=>[],
      chat:async({messages})=>{
        window.calls.push(JSON.stringify(messages))
        const n=window.calls.length
        if(n===4){
          await gate
          if(mode==='error')throw Error('offline')
        }
        const content=JSON.stringify(n%2?{...draft,args:{...draft.args,title:'Draft '+n}}:{answer:'Done '+n})
        return {content,cost:{value:0.01,source:'host'}}
      }
    },
    loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },
    loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{tasks,mode,js:read(ui+'app.js',script),css:read(ui+'app.css',style)})
  await p.goto(url)
  await p.waitForSelector('.task-list summary')
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await p.click('#ask-toggle')
  await p.check('#ask-agent')
  const send=async title=>{
    await p.fill('#ask-q',title)
    await p.click('#ask-go')
  }
  const turns=p.locator('.ask-agent-turn')
  const confirm=i=>turns.nth(i).locator('.ask-confirm:enabled')
  const active=id=>p.waitForFunction(expected=>document.activeElement.id===expected,id)
  await send('Earlier draft')
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  await confirm(0).waitFor()
  const first=turns.first()
  const revised=build==='history'||build==='annotated'
  const {importLog}=await import('./replay/crm/llm/agent.mjs')
  async function snapshot(expected,source){
    const prev=await p.evaluate(()=>[window.calls.length,window.round])
    await first.locator('.ask-export-btn').click()
    const raw=await first.locator('.ask-export').last().textContent()
    assert.equal(raw,await p.evaluate(()=>window.copies.at(-1)))
    assert.ok(!raw.includes('UNSENT'))
    const data=JSON.parse(raw)
    assert.equal(data.schema,'crm.agent-log/1')
    assert.deepEqual(importLog(data),data.events)
    const props=data.events.map((e,i)=>e.proposal?.kind==='task'?i:-1).filter(i=>i>=0)
    assert.equal(props.length,expected.length)
    if(revised)assert.deepEqual(data.task_reviews,props.map((index,i)=>({
      event_index:index,outcome:expected[i],source:Array.isArray(source)?source[i]:source,history_only:true
    })))
    else assert.equal(data.task_reviews,undefined)
    assert.deepEqual(await p.evaluate(()=>[window.calls.length,window.round]),prev)
    return data
  }
  async function replay(expected,source){
    const opener=first.locator('.ask-replay-btn')
    const before=await p.evaluate(()=>[window.calls.length,window.round,window.copies.length])
    await opener.press('Enter')
    const steps=first.locator('.ask-replay-next')
    assert.ok(await steps.evaluate(e=>e===document.activeElement))
    const n=Number((await first.locator('.ask-replay [role=status]').innerText()).split(' ')[0])
    assert.ok(n>0&&n<40)
    for(let i=0;i<n;i++)await p.keyboard.press('Enter')
    const close=first.locator('.ask-replay-close')
    assert.ok(await close.evaluate(e=>e===document.activeElement))
    const box=first.locator('.ask-replay')
    assert.equal(await box.locator('.ask-confirm,.ask-copy').count(),0)
    const notes=await box.locator('.ask-review-state').allTextContents()
    if(revised){
      assert.equal(notes.length,expected.length)
      for(const [i,note] of notes.entries()){
        assert.ok(note.includes(expected[i]),note)
        assert.ok(note.includes(Array.isArray(source)?source[i]:source),note)
      }
    }else assert.deepEqual(notes,[])
    await close.press('Enter')
    assert.ok(await opener.evaluate(e=>e===document.activeElement))
    assert.deepEqual(await p.evaluate(()=>[window.calls.length,window.round,window.copies.length]),before)
    assert.equal(await p.inputValue('#ask-q'),'UNSENT next question')
  }
  await p.fill('#ask-q','UNSENT next question')
  const initial=await snapshot(['offered'],'current')
  const prior=mode==='error'?'dismissed':mode==='stop'?'offered':'previewed'
  if(prior==='dismissed')await first.getByRole('button',{name:'Not now'}).click()
  if(prior==='previewed'){
    await confirm(0).click()
    await first.locator('.ask-copy').waitFor()
  }
  const decided=await snapshot([prior],'current')
  assert.deepEqual(initial.events,decided.events)
  await send('Second draft')
  await p.waitForFunction(()=>window.calls.length===4)
  await p.fill('#ask-q','UNSENT next question')
  await snapshot([prior,'pending'],'current')
  if(mode==='stop')await p.click('#ask-stop')
  await p.evaluate(()=>window.release())
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  const outcomes=[prior,mode==='stop'?'stopped':mode==='error'?'failed':'offered']
  const live=await snapshot(outcomes,'current')
  await replay(outcomes,'current')
  assert.equal(await p.locator('.ask-confirm:enabled').count(),outcomes.filter(x=>x==='offered').length)
  await p.keyboard.press('Escape')
  await active('ask-toggle')
  await p.click('.task-panel button')
  await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
  assert.equal(await p.locator('.task-list summary').count(),0)
  await p.click('#ask-toggle')
  assert.equal(await p.locator('.ask-copy,.ask-confirm:enabled').count(),0)
  const expired=await snapshot(outcomes,'expired')
  assert.deepEqual(live.events,expired.events)
  await replay(outcomes,'expired')
  await p.keyboard.press('Escape')
  await p.click('.task-panel button')
  await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===3)
  await p.click('#ask-toggle')
  const recovered=await snapshot(outcomes,'expired')
  assert.deepEqual(live.events,recovered.events)
  assert.equal(await p.locator('.ask-copy,.ask-confirm:enabled').count(),0)
  assert.equal(await p.evaluate(()=>window.calls.length),4)
  assert.equal(await p.inputValue('#ask-q'),'UNSENT next question')
  await send('Fresh draft')
  await confirm(2).click()
  assert.match(await turns.nth(2).locator('.ask-copy').innerText(),/org-task0002\.json/)
  await p.fill('#ask-q','UNSENT next question')
  const mixed=[...outcomes,'previewed']
  const sources=['expired','expired','current']
  const last=await snapshot(mixed,sources)
  assert.deepEqual(last.events.slice(0,live.events.length),live.events)
  await replay(mixed,sources)
  assert.equal(await p.evaluate(()=>window.calls.length),6)
  assert.deepEqual(errors,[])
  console.log(build,width,linked?'linked':'direct',mode,'PASS')
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
  try{
    for(const build of (process.argv.length>2?process.argv.slice(2):['minimal','annotated']))
      for(const width of [320,390,1366])for(const linked of [false,true])
        for(const mode of ['stop','error','recover'])await session(browser,build,width,linked,mode)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
