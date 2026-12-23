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
  combined:['1048768b55086224','530b965ddd405a38','c18206d265befd0b'],
  latest:['a67e1b96e2e739cf','024fd421469b7d4a','be18a59071374748'],
  trial:['c8d9e9ae92e9af27','b8ed0eee79e8b152','c18206d265befd0b'],
  design:['f2de7b3f6ec0592c','7662a538ffd3365d','be18a59071374748'],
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
  const p=await browser.newPage({hasTouch:true,colorScheme:width===390?'dark':'light',viewport:{width,height:width===320?568:width===390?844:900}})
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
  const editor=build==='combined'||build==='trial'
  const patched=build==='design'||build==='trial'
  const calls=await p.evaluate(()=>window.calls)
  const second=rows.nth(1)
  const at=async locator=>assert.ok(await locator.evaluate(el=>el===document.activeElement))
  const gaps={}
  for(const mode of ['Enter','Space','click','tap']){
    // Start each switch with both rows closed.
    if(await second.evaluate(el=>el.parentElement.open)){
      await second.press('Enter')
      await frames()
    }
    await refresh.focus()
    await tab()
    assert.equal(await active(),'Skip to record counts')
    await tab()
    if(editor){
      assert.equal(await active(),'Check a draft by path')
      await tab()
    }
    await at(summary)
    await tab('Enter')
    await frames()
    assert.equal(await row.getAttribute('open'),'')
    if(mode==='click'||mode==='tap'){
      await second.evaluate(el=>el.scrollIntoView({block:'center'}))
      await second[mode]()
    }else{
      await tab()
      if(editor)await tab()
      await at(second)
      await tab(mode)
    }
    await frames()
    await at(second)
    assert.equal(await p.locator('.task-list details[open]').count(),1)
    const outcome=await second.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return [el.parentElement.open,box.top-document.querySelector('nav').getBoundingClientRect().bottom,
        innerHeight-box.bottom,el.parentElement.innerText]
    })
    assert.ok(outcome[0]&&outcome[3].includes(other)&&outcome[3].includes('Confirm the review slot'))
    gaps[mode]=outcome.slice(1,3)
    if(patched)assert.ok(Math.min(...gaps[mode])>=6,JSON.stringify({build,width,mode,gaps}))
  }
  assert.equal(await p.evaluate(()=>window.calls),calls)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,gaps}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
