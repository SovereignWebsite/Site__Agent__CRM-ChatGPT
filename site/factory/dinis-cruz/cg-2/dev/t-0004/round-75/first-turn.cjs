// Only synthetic, disposable builds. All web requests are fulfilled locally or blocked.
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readFileSync,existsSync} = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')
const tasks = require('./retry-fixture.cjs')()
const pins = {
  pair:    ['277495e3c3645b80','dc7840d6bd4aa842','f4228915750a6601','fe618dff313d2f90'],
  held:    ['51075dfa2290bc43','ab4575927b366ccc','564a2aadf0adc47d','02fc4941afde6375'],
  inspect: ['9c82e1f090fedabe','e616ee2166ea668e','6555bb39584c137d','02fc4941afde6375']
}
function read(path,pin){
  const s=readFileSync(path,'utf8')
  assert.equal(createHash('sha256').update(s).digest('hex').slice(0,16),pin,path)
  return s
}
async function session(browser,build,client,width,mode){
  const web=client==='web', linked=client==='linked'
  const root=build+'/vov/', ui=root+'crm-ui/', app=build+'/web/'
  const [html,script,panel,agent]=pins[build]
  read(app+'panel.mjs',panel)
  read(app+'agent.mjs',agent)
  const path=linked?root+'loader/index.html':ui+'index.html'
  read(path,linked?'0409f435dba4d16d':html)
  const url=web?'https://crm.invalid/':pathToFileURL(path).href
  const p=await browser.newPage({serviceWorkers:'block',viewport:{width,height:width===320?568:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    const src=r.request().url()
    if(!web)return src===url?r.continue():r.abort()
    if(!src.startsWith(url)||r.request().method()!=='GET')return r.abort()
    const name=new URL(src).pathname.slice(1)||'index.html'
    if(name==='data/requests.json')return r.fulfill({json:{schema:'crm.admin.requests/1',requests:[]}})
    const file=/^data\/(team|decisions|repos)\.json$/.test(name)
      ? build+'/crm/tests/fixtures/'+name.slice(5) : app+name
    return existsSync(file)?r.fulfill({path:file}):r.abort()
  })
  await p.addInitScript(({tasks,mode,web,js,css})=>{
    const gate=new Promise(resolve=>{window.release=resolve})
    window.calls=[]
    window.copies=[]
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.copies.push(v)}}})
    async function answer(messages){
      window.calls.push(JSON.stringify(messages))
      const n=window.calls.length
      const draft={tool:'draft_board_item',args:{title:'Draft '+(n===2?1:n),next_step:'Choose dates'},why:'Example'}
      if(n===2){
        await gate
        if(mode==='error')throw Error('offline')
        if(mode==='repeat')return JSON.stringify(draft)
        return JSON.stringify({answer:'Delayed answer 2'})
      }
      return JSON.stringify(n%2?draft:{answer:'Done '+n})
    }
    if(web){
      window.LanguageModel={
        availability:async()=> 'available',
        create:async opts=>({prompt:q=>answer([opts.initialPrompts,q]),destroy(){}})
      }
      return
    }
    window.failed=false
    window.sg={app:{writable:false},vfs:{
      list:async()=>['manifest.json',...Object.keys(tasks)].map(path=>({path})),
      readText:async path=>window.failed&&path.includes("0042")?Promise.reject(Error("offline")):JSON.stringify(path==='manifest.json'
        ?{schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'}:tasks[path])
    },llm:{
      available:async()=>({ok:true}),models:async()=>[],
      chat:async({messages})=>({content:await answer(messages),cost:{value:0.01,source:'host'}})
    },loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{tasks,mode,web,js:read(ui+'app.js',script),css:read(ui+'app.css','63af3ae35394dd71')})
  await p.goto(web?url+'#/board':url)
  await p.waitForSelector(web?'tbody tr':'.task-list summary')
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await p.click('#ask-toggle')
  await p.check('#ask-agent')
  const send=async q=>{await p.fill('#ask-q',q);await p.click('#ask-go')}
  const turns=p.locator('.ask-agent-turn')
  const buttons=i=>turns.nth(i).locator('.ask-confirm:enabled')
  const done=()=>p.waitForSelector('#ask-stop',{state:'hidden'})
  const first=turns.first()
  const replay=first.locator('.ask-replay-btn')
  const interrupted=['stop','error'].includes(mode)
  const guarded=build!=='pair'
  await send('First draft')
  await p.waitForFunction(()=>window.calls.length===2)
  await p.fill('#ask-q','Unsent')
  assert.equal(await first.locator('.ask-task-step').count(),1)
  assert.equal(await buttons(0).count(),Number(!guarded))
  if(mode==='stop')await p.locator('#ask-stop').press('Enter')
  await p.keyboard.press('Escape')
  await p.click('#ask-toggle')
  const notice=await p.innerText('.ask-form')
  if(mode==='stop'){
    assert.match(notice,/Stop requested/)
    assert.doesNotMatch(notice,/Waiting for a reply/)
  }else assert.match(notice,/Waiting for a reply/)
  assert.ok(await p.isDisabled('#ask-go'))
  await p.locator('#ask-q').press('Enter')
  await p.locator('#ask-q').evaluate(q=>q.form.requestSubmit())
  assert.equal(await p.evaluate(()=>window.calls.length),2)
  await p.evaluate(()=>window.release())
  await done()
  assert.doesNotMatch(await p.innerText('.ask-form'),/Stop requested|Waiting for a reply/)
  const confirm=await buttons(0).count()
  const available=await replay.count()
  assert.equal(confirm,Number(!guarded||mode==='success'))
  assert.equal(available,Number(build==='inspect'||!interrupted||(mode==='stop'&&!guarded)))
  const expectedExport=!interrupted||(mode==='stop'&&!guarded)
  assert.equal(await first.locator('.ask-export-btn').count(),Number(expectedExport))
  const box=first.locator('.ask-replay')
  async function play(questions){
    const before=await p.evaluate(()=>window.calls.length)
    await replay.press('Enter')
    assert.ok((await box.innerText()).includes('('+questions+(questions===1?' question)':' questions)')))
    const n=Number((await box.locator('[role=status]').innerText()).split(' ')[0])
    assert.ok(n>0&&n<30)
    for(let i=0;i<n;i++)await p.keyboard.press('Enter')
    assert.equal(await box.locator('.ask-task-step').count(),questions)
    assert.equal(await box.locator('.ask-confirm,.ask-copy,.ask-export-btn').count(),0)
    assert.ok(await box.locator('.ask-replay-close').evaluate(b=>b===document.activeElement))
    assert.equal(await p.evaluate(()=>window.calls.length),before)
    if(guarded&&mode==='stop')assert.doesNotMatch(await box.innerText(),/Delayed answer 2/)
  }
  async function close(){
    await box.locator('.ask-replay-close').press('Enter')
    assert.ok(await replay.evaluate(b=>b===document.activeElement))
  }
  if(available){
    await play(1)
    if(!web){
      await p.keyboard.press('Escape')
      await p.evaluate(()=>{window.failed=true})
      await p.click('.task-panel button')
      await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
      assert.equal(await p.locator('.task-list summary').count(),0)
      await p.click('#ask-toggle')
      assert.match(await box.innerText(),/Source expired/)
      assert.equal(await buttons(0).count(),0)
      await p.keyboard.press('Escape')
      await p.evaluate(()=>{window.failed=false})
      await p.click('.task-panel button')
      await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===2)
      await p.click('#ask-toggle')
      assert.match(await box.innerText(),/Source expired/)
      assert.equal(await buttons(0).count(),0)
    }
    await close()
  }
  assert.equal(await p.inputValue('#ask-q'),'Unsent')
  await send('Fresh draft')
  await done()
  await buttons(1).waitFor()
  if(available){
    await play(2)
    if(!web)assert.equal(await box.locator('.ask-earlier').count(),1)
    await close()
  }
  assert.equal(await p.evaluate(()=>window.calls.length),4)
  assert.equal(await p.evaluate(()=>window.calls[2].includes('Delayed answer 2')),mode==='success'||(!guarded&&mode==='stop'))
  assert.deepEqual(await p.evaluate(()=>window.copies),[])
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,client,width,mode,confirm,available}))
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
  try{
    for(const build of process.argv.slice(2))
      for(const client of ['web','direct','linked'])
        for(const width of [320,390,1366])
          for(const mode of ['stop','error','repeat','success'])await session(browser,build,client,width,mode)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
