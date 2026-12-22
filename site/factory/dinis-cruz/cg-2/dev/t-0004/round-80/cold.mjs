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
  retry:['449a5bd9dccc720f','62d3deed63266a10','be18a59071374748'],
  design:['7c9265250eaf3b18','51fb37ffcd7360c7','be18a59071374748'],
  trial:['a6c6636e46c1fa95','85b5494c9fd238f5','be18a59071374748']
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked,initial){
  const input=copy(folder)
  const {path,other,request}=input
  const patched=build==="retry"
  const files=input.files
  const root=build+'/vov/', ui=root+'crm-ui/'
  const [html,js,css]=pins[build]
  const pageFile=linked?root+'loader/index.html':ui+'index.html'
  read(pageFile,linked?'0409f435dba4d16d':html)
  const url=pathToFileURL(pageFile).href
  const p=await browser.newPage({viewport:{width,height:width===320?568:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await p.addInitScript(({files,js,css,other,initial})=>{

    window.data={...files}
    window.mode=initial
    window.calls=0
    window.sg={app:{writable:false},vfs:{
      list:async prefix=>{
        if(!prefix)window.calls++
        if(mode==='error')throw Error('synthetic-failure-detail')
        if(mode==='held')await window.gate
        if(mode==='badRoot')return null
        if(mode==='badEntry')return [{name:'manifest.json'},{}]
        if(mode==='fallback'&&!prefix)throw Error('use slash')
        if(mode==='badChild'||mode==='emptyChild'){
          const root=other.split('/')[0]
          if(!prefix)return [{name:'manifest.json'},{name:root,dir:true}]
          if(prefix===root+'/')return [{name:'tasks',dir:true}]
          return mode==='badChild'?null:[]
        }
        return ['manifest.json',...Object.keys(data)].map(path=>({path}))
      },
      readText:async path=>{
        if(mode==='offline'&&path===other)throw Error('offline')
        return path==='manifest.json'?JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'}):data[path]
      }
    },loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const style=document.createElement('style');style.textContent=css;document.head.append(style)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const script=document.createElement('script');script.textContent=js;document.body.append(script)
    }}
  },{files,other,initial,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const refresh=p.locator('.task-head button:has-text("Refresh tasks")')
  const retry=p.getByRole('button',{name:'Retry vault read'})
  const rows=p.locator('.task-list summary')
  const status=p.locator('#task-status')
  const active=()=>p.evaluate(()=>document.activeElement.innerText)
  const paused=()=>p.evaluate(()=>!taskLoad)
  async function verifyInitialFailure(){
    await p.getByText(/Could not read the vault/).first().waitFor()
    assert.ok(await paused())
    assert.equal(await status.count(),0)
    assert.equal(await rows.count(),0)
    assert.equal(await retry.count(),patched?1:0)
    assert.equal((await p.locator('main').innerText()).includes('synthetic-failure-detail'),!patched&&initial==='error')
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  async function retryCold(){
    assert.ok(await p.locator('#ask-toggle').isDisabled())
    await p.evaluate(()=>{window.host=window.sg;delete window.sg})
    await retry.press('Enter')
    assert.ok(await p.evaluate(()=>!DEMO_MODE&&!taskLoad))
    await p.evaluate(()=>{window.sg=window.host;window.mode='badRoot'})
    await retry.press('Enter')
    await p.waitForFunction(()=>!document.querySelector('#main button').hasAttribute('aria-disabled'))
    assert.equal(await active(),'Retry vault read')
    await p.evaluate(()=>{
      window.calls=0
      window.mode='held'
      window.gate=new Promise(resolve=>{window.release=resolve})
    })
    await retry.press('Enter')
    await p.keyboard.press('Space')
    assert.equal(await p.evaluate(()=>window.calls),1)
    assert.equal(await retry.getAttribute('aria-disabled'),'true')
    assert.ok(await paused())
    await p.evaluate(first=>{window.mode=first;window.release()},initial==='badChild'?'offline':'normal')
    await refresh.waitFor()
    assert.equal(await active(),'Refresh tasks')
    assert.equal(await retry.count(),0)
    if(initial==='badChild'){
      assert.equal(await rows.count(),0)
      assert.ok((await status.innerText()).includes('unavailable')&&await paused())
      await p.evaluate(()=>window.mode='normal')
      await refresh.press('Enter')
      await p.locator('.task-list summary').first().waitFor()
    }
    assert.equal(await rows.count(),2)
    assert.equal(await paused(),false)
    assert.ok(await p.locator('#ask-toggle').isEnabled())
    await p.locator('#ask-toggle').press('Enter')
    await p.locator('#ask-q').waitFor()
    await p.keyboard.press('Escape')
  }
  async function checkSelection(){
    await rows.first().waitFor()
    const current=p.locator('details[data-path="'+path+'"] summary')
    await current.press('Enter')
    const changed={...files,[path]:files[path].replace('"r2"','"r3"')}
    assert.throws(()=>previewTitle(crm,{...input,files:changed},request),/Stale/)
    await p.evaluate(f=>window.data=f,changed)
    await refresh.press('Enter')
    await current.locator('.badge').waitFor()
    assert.ok((await current.innerText()).includes('File changed'))
    await current.press('Enter')
    await p.evaluate(key=>delete window.data[key],path)
    await refresh.press('Enter')
    await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===1)
    assert.equal(await active(),'Refresh tasks')
    const cdp=await p.context().newCDPSession(p)
    async function description(){
      const {nodes}=await cdp.send('Accessibility.getFullAXTree')
      const focused=nodes.find(n=>n.role.value!=='RootWebArea'&&n.properties?.some(a=>a.name==='focused'&&a.value.value))
      assert.ok(focused)
      return focused.description?.value||''
    }
    const notice=build==='trial'?'previous task path':'previous location'
    assert.ok((await description()).includes(notice))
    for(let i=0;i<3&&await active()!=='Check agenda';i++)await p.keyboard.press('Tab')
    assert.equal(await active(),'Check agenda')
    const d=await description()
    assert.ok(d.includes('1 open task'),d)
    assert.equal(d.includes(notice),build==='trial')
    await refresh.press('Enter')
    await p.locator('.task-head button:enabled').waitFor()
    assert.equal((await description()).includes(notice),false)
    await cdp.detach()
  }
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  if(initial==='normal')await checkSelection()
  else{
    await verifyInitialFailure()
    if(patched)await retryCold()
  }
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct',initial,'PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const build of Object.keys(pins))for(const folder of ['crm','board'])
    for(const width of [320,390,1366])for(const linked of [false,true]){
      const cases=build==='trial'?['normal']:['normal','error','badChild','badEntry']
      for(const mode of cases)await run(browser,build,folder,width,linked,mode)
    }
}finally{await browser.close()}
