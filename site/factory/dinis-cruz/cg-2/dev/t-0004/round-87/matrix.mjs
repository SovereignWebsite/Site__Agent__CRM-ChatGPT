// Chromium with synthetic local files only. No writable host API.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import * as crm from './dev/crm/model/crm.mjs'
import {previewTitle} from './title-preview.mjs'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const pins={
  resize:['6cd52cff91e3423b','06e8b138901fdcfb','be18a59071374748'],
  dev:['de205268de8dd082','b7d544507f64096f','be18a59071374748'],
  nav:['8350f86fc50bbcab','6eb623a0132e8084','be18a59071374748'],
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked){
  const input=copy(folder)
  const {path,other,request}=input
  const files=input.files
  const root=build+'/vov/', ui=root+'crm-ui/'
  const [html,js,css]=pins[build]
  const pageFile=linked?root+'loader/index.html':ui+'index.html'
  read(pageFile,linked?'0409f435dba4d16d':html)
  const url=pathToFileURL(pageFile).href
  const p=await browser.newPage({colorScheme:width===390?'dark':'light',viewport:{width,height:width===320?568:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  const a={...files}
  const b={...a,[path]:files[path].replace('"r2"','"r3"')}
  const list=Object.keys(a)
  const draft=previewTitle(crm,{files:a,list},request)
  assert.throws(()=>previewTitle(crm,{files:b,list},request),/Stale/)
  const fresh=previewTitle(crm,{files:b,list},{...request,baseText:b[path]})
  const reopen={...b,[path]:fresh.text}
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r3')
  await p.addInitScript(({a,reopen,other,js,css})=>{
    window.data=performance.getEntriesByType('navigation')[0]?.type==='reload'?reopen:a
    window.fail=false; window.calls=0
    const vfs={}
    async function list(){
      window.calls++
      if(window.fail==='empty')return []
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      window.calls++
      if(this!==vfs||window.fail==='both'&&path!=='manifest.json'||window.fail==='one'&&path===other)throw Error('offline')
      return path==='manifest.json'?JSON.stringify({schema:'crm.vault/1',owner:'Example',name:'Example',synthetic:true,confidential:false,layout:'board/1'}):data[path]
    }
    Object.defineProperties(vfs,{
      list:{get:()=>list.bind(vfs)},readText:{get:()=>readText.bind(vfs)}
    })
    window.sg={app:{writable:false},vfs,loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{a,reopen,other,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const rows=p.locator('.task-list summary')
  const row=p.locator('details[data-path="'+path+'"]')
  const summary=row.locator('summary')
  const refresh=p.locator('.task-head button')
  const initial=p.viewportSize()
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))))
  const tab=key=>p.keyboard.press(key||'Tab')
  const active=()=>p.evaluate(()=>document.activeElement.innerText)
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await rows.count(),2)
  await refresh.focus()
  await tab()
  assert.equal(await active(),'Skip to record counts')
  const calls=await p.evaluate(()=>window.calls)
  const gap=()=>p.evaluate(()=>{
    const el=document.activeElement,r=el.getBoundingClientRect(),m=document.querySelector('nav').getBoundingClientRect()
    return [Math.round(r.top-m.bottom),Math.round(innerHeight-r.bottom)]
  })
  const steps=[]
  const fits=pair=>pair.every(n=>n>=6)
  const reverse=async()=>{
    await tab('Enter')
    await tab()
    for(let i=0;i<4;i++)await tab()
    for(let i=0;i<4;i++)await tab('Shift+Tab')
    assert.ok(await p.evaluate(()=>document.activeElement===document.querySelector('.stat')))
  }
  const controls=[rows.nth(1),rows.first(),p.locator('.task-index button'),refresh]
  const checkStop=async locator=>assert.ok(await locator.evaluate(el=>el===document.activeElement))
  await reverse()
  const baseline=[]
  for(const locator of controls){
    await tab('Shift+Tab')
    await checkStop(locator)
    baseline.push(await gap())
  }
  if(build!=='dev')assert.ok(baseline.every(fits),JSON.stringify(baseline))
  await tab()
  await reverse()
  async function check(name){
    const handle=await p.evaluateHandle(()=>document.activeElement)
    const start=await gap()
    await p.setViewportSize({width:initial.width===320?390:320,height:360})
    await frames()
    const rotated=await gap()
    await p.setViewportSize(initial)
    await frames()
    const restored=await gap()
    assert.ok(await handle.evaluate(el=>el===document.activeElement))
    steps.push([name,start,rotated,restored])
    if(build==='resize')assert.ok([start,rotated,restored].every(fits),JSON.stringify(steps))
  }
  await check('count')
  for(const [i,locator] of controls.entries()){
    await tab('Shift+Tab')
    await checkStop(locator)
    await check(['second','first','skip','refresh'][i])
  }
  await tab()
  await tab()
  await checkStop(rows.first())
  await tab('Enter')
  assert.ok(await rows.first().evaluate(el=>el.parentElement.open))
  await check('open')
  assert.equal(await p.evaluate(()=>window.calls),calls)
  // Reopen the new synthetic revision. Only the proposal rebased on r3 is current.
  await p.reload()
  await summary.waitFor()
  assert.equal(await p.evaluate(key=>window.data[key],path),fresh.text)
  for(const failure of ['one','both','empty']){
    await p.evaluate(mode=>{
      window.fail=mode
      window.dispatchEvent(new Event('resize'))
      document.querySelector('.task-head button').click()
    },failure)
    await p.waitForFunction(msg=>document.querySelector('#task-status').textContent.includes(msg),
      failure==='empty'?'0 open tasks':'unavailable')
    assert.equal(await rows.count(),0)
    if(failure!=='empty')assert.ok(await p.evaluate(()=>!taskLoad))
    await p.evaluate(()=>window.fail=false)
    await refresh.press('Enter')
    await summary.waitFor()
    await frames()
    assert.equal(await rows.count(),2)
    await checkStop(refresh)
    if(build==='resize')assert.ok(fits(await gap()),'retry focus')
  }
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,baseline,steps}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [390,320,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
