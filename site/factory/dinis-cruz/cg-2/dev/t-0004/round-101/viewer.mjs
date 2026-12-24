import * as crm from './dev/crm/model/crm.mjs'
import {taskCoverage,previewTitle} from './title-preview.mjs'
// Chromium, synthetic records, no live host.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const root='dev/vov'
const read=file=>readFileSync(root+'/'+file,'utf8')
const hash=file=>createHash('sha256').update(read(file)).digest('hex').slice(0,16)
const assets=['crm-ui/index.html','crm-ui/app.js','crm-ui/app.css','loader/index.html'].map(hash)
assert.deepEqual(assets,['de205268de8dd082','b7d544507f64096f','be18a59071374748','0409f435dba4d16d'])
const js=read('crm-ui/app.js'), css=read('crm-ui/app.css')
async function run(browser,folder,width,linked){
  const {files,path,other,request}=copy(folder)
  const url=pathToFileURL(root+(linked?'/loader/index.html':'/crm-ui/index.html')).href
  const page=await browser.newPage({hasTouch:true,viewport:{width,height:width===320?568:width===390?844:900}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.addInitScript(({files,js,css})=>{
    const manifest=JSON.stringify({schema:'crm.vault/1',owner:'Example',name:'Example',synthetic:true,layout:'board/1'})
    window.calls=0
    window.snapshot={files,fail:[]}
    window.sg={app:{writable:false},llm:{async chat(){window.calls++;throw Error('unexpected chat')}},vfs:{
      async list(){
        return ['manifest.json',...Object.keys(window.snapshot.files)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
      },
      async readText(key){
        if(window.snapshot.fail.includes(key))throw Error('offline')
        return key==='manifest.json'?manifest:window.snapshot.files[key]
      }
    },async loadCss(path){
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      document.head.append(Object.assign(document.createElement('style'),{textContent:css}))
    },async loadJs(path){
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      document.body.append(Object.assign(document.createElement('script'),{textContent:js}))
    }}
  },{files,js,css})
  await page.goto(url)
  if(linked)await page.waitForFunction(()=>window.__crmUiFrom==="subvaults/crm-ui/")
  const refresh=page.locator('.task-head button')
  const rows=page.locator('.task-list summary')
  const notice=page.locator('#ask-task-state')
  const status=page.locator('#task-status')
  await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent.startsWith('2 open'))
  await rows.first().press('Enter')
  assert.equal(await page.locator('.task-list details[open] dd').last().innerText(),path)

  async function load(data,fail,expected){
    const snapshot={list:Object.keys(data),files:{...data}}
    for(const k of fail)delete snapshot.files[k]
    const coverage=taskCoverage(crm,snapshot)
    assert.equal(coverage.state,expected)
    await page.evaluate(x=>{window.snapshot=x},{files:data,fail})
    await refresh.press('Enter')
    await page.waitForFunction(()=>!document.querySelector('.task-head button')?.disabled&&
      !document.querySelector('#task-status')?.textContent.includes('Reading'))
    const blocked=expected==='incomplete'
    assert.equal(await notice.evaluate(el=>el.hidden),!blocked)
    if(blocked){
      assert.match(await notice.textContent(),/^Task proposals paused/)
      assert.match(await status.innerText(),/^Task total unavailable/)
      assert.equal(await rows.count(),0)
      assert.throws(()=>previewTitle(crm,snapshot,request),/Incomplete|Invalid source/)
    }else{
      assert.match(await status.innerText(),new RegExp('^'+coverage.open+' open task'))
      assert.equal(await rows.count(),coverage.open)
    }
    assert.ok(await refresh.evaluate(el=>document.activeElement===el))
    assert.equal(await page.locator('.task-list details[open]').count(),0)
    return snapshot
  }
  const invalid={...files,[other]:JSON.stringify({...JSON.parse(files[other]),stage:'unknown'})}
  await load(invalid,[],'incomplete')
  await load(files,[other],'incomplete')
  await load(files,[path,other],'incomplete')
  await load({},[],'empty')
  const revised={...files,[path]:files[path].replace('r2','r3')}
  const retry=await load(revised,[],'complete')
  assert.throws(()=>previewTitle(crm,retry,request),/Stale/)
  const fresh=previewTitle(crm,retry,{...request,baseText:revised[path]})
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r3')
  await rows.first().press('Enter')
  assert.equal(await page.locator('.task-list details[open] dd').last().innerText(),path)
  assert.equal(await page.evaluate(()=>window.calls),0)
  assert.deepEqual(errors,[])
  await page.close()
  return {folder,width,linked}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const results=[]
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366]){
    const pair=await Promise.all([false,true].map(linked=>run(browser,folder,width,linked)))
    for(const row of pair){results.push(row);console.log(JSON.stringify(row))}
  }
}finally{await browser.close()}
assert.equal(results.length,12)
