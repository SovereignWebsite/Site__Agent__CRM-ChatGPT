// Only synthetic, disposable builds. All web requests are fulfilled locally or blocked.
const assert = require('node:assert/strict')
const {createHash} = require('node:crypto')
const {readFileSync,existsSync} = require('node:fs')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')
const tasks = require('./retry-fixture.cjs')()
const pins = {
  guarded:['a64db9241ebd5ba1','42ac18b7a9e437e0','b5823c1b4759cbb9','02fc4941afde6375'],
  replay: ['c34a0bcc573ed799','84e76dd6dbd7fea4','ff45a169dfcade40','fe618dff313d2f90'],
  held:   ['2614e03159af23d9','a3d731fb51a1678d','1f9ba32c927519db','893d6641af4b2bd6'],
  stop:   ['e4001ed167c0cb64','dcb9ad3881167840','29541d2f8f6f14bb','c3ea0c74206ede73'],
  both:   ['cc8178fb2b80ca88','aea862a23cc7a772','83b6a90a1f869be4','02fc4941afde6375']
}
function read(path,pin){
  const s=readFileSync(path,'utf8')
  assert.equal(createHash('sha256').update(s).digest('hex').slice(0,16),pin,path)
  return s
}
async function session(browser,build,client,width,mode){
  const web=client==='web', linked=client==='linked'
  const root=build+'/vov/', ui=root+'crm-ui/', app=build+'/site/app/'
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
      const draft={tool:'draft_board_item',args:{title:'Draft '+(n===4?3:n),next_step:'Choose dates'},why:'Example'}
      if(n===4){
        await gate
        if(mode==='error')throw Error('offline')
        if(mode==='repeat')return JSON.stringify(draft)
        return JSON.stringify({answer:'Delayed answer 4'})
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
    window.sg={app:{writable:false},vfs:{
      list:async()=>['manifest.json',...Object.keys(tasks)].map(path=>({path})),
      readText:async path=>JSON.stringify(path==='manifest.json'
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
  },{tasks,mode,web,js:read(ui+'app.js',script),css:read(ui+'app.css','73b4160f196916d3')})
  await p.goto(web?url+'#/board':url)
  await p.waitForSelector(web?'tbody tr':'.task-list summary')
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await p.click('#ask-toggle')
  await p.check('#ask-agent')
  const send=async q=>{await p.fill('#ask-q',q);await p.click('#ask-go')}
  const turns=p.locator('.ask-agent-turn')
  const buttons=i=>turns.nth(i).locator('.ask-confirm:enabled')
  const done=()=>p.waitForSelector('#ask-stop',{state:'hidden'})
  await send('First draft')
  await done()
  await buttons(0).waitFor()
  await send('Second draft')
  await p.waitForFunction(()=>window.calls.length===4)
  await p.fill('#ask-q','Unsent')
  assert.equal(await turns.nth(1).locator('.ask-task-step').count(),1)
  const pending=await buttons(1).count()
  if(mode==='stop')await p.locator('#ask-stop').press('Enter')
  const cancel=build==='guarded'||build==='both'||build==='stop'
  const held=build==='guarded'||build==='both'||build==='held'
  if(cancel&&mode==='stop'){
    assert.match(await p.innerText('#ask-status'),/Stopping/)
    assert.equal(await p.evaluate(()=>document.activeElement.id),'ask-q')
  }
  if(build==='guarded'){
    await p.keyboard.press('Escape')
    await p.click('#ask-toggle')
    assert.ok(await p.isDisabled('#ask-go'))
    assert.ok(await p.isDisabled('#ask-hello'))
    await p.locator('#ask-q').press('Enter')
    await p.locator('#ask-q').evaluate(q=>q.form.requestSubmit())
    assert.equal(await turns.count(),2)
    assert.equal(await p.evaluate(()=>window.calls.length),4)
  }
  await p.evaluate(()=>window.release())
  await done()
  const after=await buttons(1).count()
  const delayed=(await turns.nth(1).locator('.ask-text').innerText()).includes('Delayed answer 4')
  assert.equal(await buttons(0).count(),1)
  assert.equal(await p.inputValue('#ask-q'),'Unsent')
  if(after){
    await buttons(1).press('Enter')
    await turns.nth(1).locator('.ask-copy').waitFor()
  }
  await send('Third draft')
  await done()
  await buttons(2).waitFor()
  assert.equal(await buttons(0).count(),1)
  assert.equal(await p.locator('.ask-copy').count(),after)
  const history=await p.evaluate(()=>window.calls[4].includes('Delayed answer 4'))
  assert.equal(await p.evaluate(()=>window.calls.length),6)
  assert.deepEqual(await p.evaluate(()=>window.copies),[])
  assert.deepEqual(errors,[])
  assert.equal(pending,Number(!held))
  assert.equal(after,Number(!held||mode==='success'))
  assert.equal(delayed,mode==='success'||(mode==='stop'&&!cancel))
  assert.equal(history,delayed)
  console.log(JSON.stringify({build,client,width,mode,pending,after,delayed,history}))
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
