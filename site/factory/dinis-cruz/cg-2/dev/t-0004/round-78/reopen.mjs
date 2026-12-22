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
  dev:['de205268de8dd082','b7d544507f64096f','be18a59071374748'],
  replay:['c34cd9a5d6d13e86','166c7237ac8354ca','2970feb88f8fa5c8']
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked){
  const input=copy(folder)
  const {path,other,request}=input
  const preview=previewTitle(crm,input,request)
  const files=JSON.parse(JSON.stringify({...input.files,[path]:preview.text}))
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
  await p.addInitScript(({files,js,css,other})=>{
    window.fail=false
    window.sg={app:{writable:false},vfs:{
      list:async()=>['manifest.json',...Object.keys(files)].map(path=>({path})),
      readText:async path=>{
        if(window.fail&&path===other)throw Error('offline')
        return path==='manifest.json'?JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'}):files[path]
      }
    },loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const style=document.createElement('style');style.textContent=css;document.head.append(style)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const script=document.createElement('script');script.textContent=js;document.body.append(script)
    }}
  },{files,other,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const row=p.locator('.task-list details[data-path="'+path+'"]')
  async function verify(){
    await row.locator('summary').waitFor()
    assert.equal(await row.locator('summary').innerText(),request.title)
    if(!await row.evaluate(r=>r.open))await row.locator('summary').click()
    const text=await row.innerText()
    for(const v of ['Design','Select two dates before review.',path])assert.ok(text.includes(v),text)
    assert.equal(await p.locator('.task-list summary').count(),2)
    const record=await p.evaluate(()=>V.tasks.find(t=>t.id==='t-0042'))
    assert.deepEqual(record,JSON.parse(preview.text))
    assert.deepEqual(record.x_evidence,JSON.parse(request.baseText).x_evidence)
  }
  await verify()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await p.evaluate(()=>{window.fail=true})
  await p.click('.task-panel button')
  await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
  assert.equal(await p.locator('.task-list summary').count(),0)
  await p.evaluate(()=>{window.fail=false})
  await p.click('.task-panel button')
  await verify()
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct','PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const build of Object.keys(pins))for(const folder of ['crm','board'])
    for(const width of [320,390,1366])for(const linked of [false,true])await run(browser,build,folder,width,linked)
}finally{await browser.close()}
