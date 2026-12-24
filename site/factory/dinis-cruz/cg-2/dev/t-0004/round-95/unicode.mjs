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
  design:['7d6030b0f2cae9e0','1f7e8ff5a21fa506','7ec5a260c17e5785'],
  trial:['e047b3bed51afb41','b753616e304599ca','7ec5a260c17e5785'],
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
  const composed='Review caf\u00e9', decomposed='Review cafe\u0301'
  const date='2026-12-24'
  const pair=(first,second,left=date,right=date)=>({
    [path]:make(path,left,{title:first}),[other]:make(other,right,{title:second})
  })
  const a=pair(composed,decomposed)
  const b=pair(decomposed,decomposed)
  assert.notEqual(a[path],b[path])
  assert.equal(a[path].normalize('NFC'),b[path].normalize('NFC'))
  const list=Object.keys(a)
  const preview=(snapshot,baseText)=>previewTitle(crm,{files:snapshot,list},{...request,baseText})
  assert.throws(()=>preview(b,a[path]),/Stale/)
  const fresh=preview(b,b[path])
  assert.equal(JSON.parse(fresh.text).next_step_due,date)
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
  const focused=locator=>locator.evaluate(el=>el===document.activeElement)
  const reload=async(snapshot,fail=false)=>{
    await p.evaluate(({snapshot,fail})=>{window.data=snapshot;window.fail=fail},{snapshot,fail})
    await refresh.press('Enter')
    await p.waitForFunction(()=>!document.querySelector('.task-head button').disabled &&
      !document.querySelector('#task-status').textContent.includes('Reading'))
    await frames()
  }
  const distinct={}
  async function check(key,snapshot,ids){
    await reload(snapshot)
    const vault=crm.readVault(snapshot)
    const tasks=crm.taskBoard(vault,Date.parse('2026-12-23T12:00:00Z')).filter(t=>t.open)
    const paths=tasks.map(t=>vault.board_paths.tasks.get(t.id))
    assert.deepEqual(await rows.evaluateAll(els=>els.map(el=>el.parentElement.dataset.path)),paths)
    const {root}=await cdp.send('DOM.getDocument')
    const names=[],visible=[]
    for(const [i,t] of tasks.entries()){
      const selector='details[data-path="'+paths[i]+'"] summary'
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector})
      const {nodes}=await cdp.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false})
      const name=nodes[0].name.value.replace(/\s+/g,' ').trim()
      const item=rows.nth(i)
      const label=t.title.trim().replace(/\s+/g,' ')
      assert.equal(await item.evaluate(el=>el.firstChild.nodeValue),label)
      const expected=label+(ids?' · '+t.id:'')+(t.next_step_due?' · Due '+t.next_step_due:'')
      const rendered=(await item.innerText()).replace(/\s+/g,' ').trim()
      assert.equal(rendered,expected)
      assert.equal(name,expected)
      names.push(name.normalize('NFC'))
      visible.push(rendered.normalize('NFC'))
    }
    const different=new Set(names).size===2
    assert.equal(new Set(visible).size===2,different)
    assert.equal(different,ids||key.startsWith('control'),key)
    distinct[key]=different
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  const normalized=build!=='dated'
  await check('ring',pair('Review \u00c5','Review A\u030a'),normalized)
  await check('hangul',pair('Review \uac00','Review \u1100\u1161'),normalized)
  await check('spaces',pair('Review   pilot','Review pilot'),true)
  await check('controlAccent',pair(composed,'Review cafe'),false)
  await check('controlCase',pair(composed,composed.toUpperCase()),false)
  await check('controlNumber',pair('Review ①','Review 1'),false)
  await check('literalDate',pair(title,title+' · Due '+date,date,null),build==='trial')
  await check('accent',a,normalized)

  const sibling=p.locator('details[data-path="'+other+'"]')
  await sibling.locator('summary').press('Enter')
  await frames()
  await reload(pair(composed,decomposed,date,'2026-12-23'))
  assert.ok(await focused(rows.first()))
  assert.ok(await focused(sibling.locator('summary')))
  await tab('Space')
  await frames()
  assert.equal(await sibling.locator('dd').last().innerText(),other)
  await reload(a)
  await summary.press('Enter')
  await frames()
  await reload(b)
  assert.ok(await focused(summary))
  assert.match(await summary.innerText(),/File changed/)
  await tab('Enter')
  await frames()
  assert.equal(await row.locator('dd').last().innerText(),path)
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
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,distinct,reordered:true,staleRejected:true}))
  await p.close()
}
const builds=process.argv.length>2?process.argv.slice(2):['dated','trial']
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(builds.map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
