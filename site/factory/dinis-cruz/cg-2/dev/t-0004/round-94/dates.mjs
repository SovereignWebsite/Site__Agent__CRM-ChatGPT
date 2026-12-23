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
  dated:['657b4d6fcab433ba','aca9459176dc4547','7ec5a260c17e5785'],
  grouped:['eccabecc229d5ea3','927347ca8b800019','42d19afbf8184c97'],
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
  const title='Review pilot reply'
  const make=(key,due,extra={})=>JSON.stringify({...JSON.parse(files[key]),title,owner:'Design',stage:'working',
    next_step_due:due,...extra},null,2)+'\n'
  const a={[path]:make(path,'2026-12-24'),[other]:make(other,'2026-12-25')}
  const b={...a,[path]:make(path,'2026-12-26')}
  const list=Object.keys(a)
  const preview=(snapshot,baseText)=>previewTitle(crm,{files:snapshot,list},{...request,baseText})
  assert.throws(()=>preview(b,a[path]),/Stale/)
  const fresh=preview(b,b[path])
  assert.equal(JSON.parse(fresh.text).next_step_due,'2026-12-26')
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r2')
  await p.addInitScript(({a,other,js,css})=>{
    window.data=a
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
  },{a,other,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const rows=p.locator('.task-list summary')
  const row=p.locator('details[data-path="'+path+'"]')
  const summary=row.locator('summary')
  const refresh=p.locator('.task-head button')
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))))
  const tab=key=>p.keyboard.press(key||'Tab')
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await rows.count(),2)
  const cdp=await p.context().newCDPSession(p)
  await cdp.send('Accessibility.enable')
  const patched=build==='dated'
  const status=p.locator('#task-status')
  const focused=locator=>locator.evaluate(el=>el===document.activeElement)
  const reload=async(snapshot,fail=false)=>{
    await p.evaluate(({snapshot,fail})=>{window.data=snapshot;window.fail=fail},{snapshot,fail})
    await refresh.press('Enter')
    await p.waitForFunction(()=>!document.querySelector('.task-head button').disabled &&
      !document.querySelector('#task-status').textContent.includes('Reading'))
    await frames()
  }
  let labels=0, distinct=0
  async function check(snapshot,duplicate=true){
    const vault=crm.readVault(snapshot)
    const tasks=crm.taskBoard(vault,Date.parse('2026-12-23T12:00:00Z')).filter(t=>t.open)
    const expected=tasks.map(t=>vault.board_paths.tasks.get(t.id))
    assert.deepEqual(await rows.evaluateAll(els=>els.map(el=>el.parentElement.dataset.path)),expected)
    const {root}=await cdp.send('DOM.getDocument')
    const names=[]
    for(const [index,t] of tasks.entries()){
      const selector='details[data-path="'+expected[index]+'"] summary'
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector})
      const {nodes}=await cdp.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false})
      const name=nodes[0].name.value
      const visible=await rows.nth(index).innerText()
      const label=title+(patched&&duplicate?' · '+t.id:'')+(patched&&t.next_step_due?' · Due '+t.next_step_due:'')
      for(const value of [visible,name])assert.ok(value.replace(/\s+/g,' ').startsWith(label),JSON.stringify({value,label}))
      names.push(name)
      labels++
    }
    if(duplicate){
      assert.equal(new Set(names).size,patched?2:1)
      if(names[0]!==names[1])distinct++
    }
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    return expected
  }
  assert.deepEqual(await check(a),[path,other])
  await summary.press('Enter')
  await frames()
  // Reorder on a due-date edit alone. No timestamp, title or evidence change.
  await reload(b)
  assert.ok(await focused(summary))
  assert.equal(await rows.nth(1).evaluate(el=>el.parentElement.dataset.path),path)
  assert.match(await summary.innerText(),/File changed/)
  if(patched)assert.match(await summary.innerText(),/t-0042.*Due 2026-12-26/s)
  await tab('Enter')
  await frames()
  assert.equal(await row.locator('dd').last().innerText(),path)
  const noticeGap=await summary.evaluate(el=>[
    el.getBoundingClientRect().top-document.querySelector('nav').getBoundingClientRect().bottom,
    innerHeight-el.parentElement.querySelector('.msg').getBoundingClientRect().bottom])
  assert.ok(Math.min(...noticeGap)>=6,JSON.stringify({build,width,noticeGap}))
  const before=await p.evaluate(()=>window.calls)
  for(const [key,body,expected] of [[other,b[other],/Different path/],[path,a[path],/Text differs/],[path,b[path],/matches this copy/]]){
    await row.locator('button[aria-expanded]').press('Enter')
    await row.locator('textarea').fill(key+'\n'+body)
    await tab()
    await tab('Enter')
    await frames()
    assert.match(await row.locator('[role=status]').innerText(),expected)
  }
  assert.equal(await p.evaluate(()=>window.calls),before)
  for(const fail of ['one','both']){
    await reload(b,fail)
    assert.match(await status.innerText(),/unavailable/)
    assert.equal(await p.locator('.task-list details,.draft-check,#task-comparison').count(),0)
    await reload(b)
    assert.ok(await focused(summary))
    assert.deepEqual(await check(b),[other,path])
    await tab('Enter')
    await frames()
  }
  const done={...b,[path]:make(path,'2026-12-26',{stage:'done'})}
  await reload(done)
  assert.ok(await focused(refresh))
  assert.match(await p.locator('#task-selection').innerText(),/No open task/)
  assert.deepEqual(await check(done,false),[other])
  await reload({})
  assert.match(await status.innerText(),/^0 open tasks/)
  for(const due of ['2026-12-25',undefined]){
    const tied={[other]:make(other,due,{title:'Review  pilot reply'}),[path]:make(path,due)}
    await reload(tied)
    assert.deepEqual(await check(tied),[path,other])
    if(!due)assert.ok(!(await rows.first().innerText()).includes('Due'))
  }
  // Long valid IDs must wrap without pushing the page sideways.
  const longId='sample-'+'x'.repeat(57)
  const longPath=folder+'/tasks/'+longId+'.json'
  const wide={[path]:a[path],[longPath]:make(other,'2026-12-25',{id:longId})}
  await reload(wide)
  await check(wide)
  await reload({[path]:make(path,undefined)})
  assert.deepEqual(await check({[path]:make(path,undefined)},false),[path])
  assert.equal(await summary.innerText(),title)
  assert.deepEqual(errors,[])
  assert.equal(labels,14)
  assert.equal(distinct,patched?6:0)
  console.log(JSON.stringify({build,folder,width,linked,labels,distinct,noticeGap}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
