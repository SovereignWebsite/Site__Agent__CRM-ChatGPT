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
  stacked:['d596f16e5fcd5d20','8fac187bec9caf00','42d19afbf8184c97'],
  revised:['21ae3d8386809d38','25863204ff63aa5b','42d19afbf8184c97'],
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
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))))
  const tab=key=>p.keyboard.press(key||'Tab')
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await rows.count(),2)
  const source=a[path]
  const status=p.locator('#task-status')
  const note=p.locator('#task-comparison')
  const badge=summary.locator('.badge')
  const field=row.locator('textarea')
  const compare=async (text,matches)=>{
    const calls=await p.evaluate(()=>window.calls)
    await row.locator('button[aria-expanded]').press('Enter')
    await field.fill(path+'\n'+text)
    await tab()
    await tab('Enter')
    await frames()
    const result=await row.locator('[role=status]').innerText()
    assert.match(result,matches?/matches this copy.*remote save is still unverified/:/Text differs/)
    assert.equal(await field.inputValue(),'')
    assert.equal(await p.evaluate(()=>window.calls),calls)
  }
  const refreshWith=async (text,fail=false)=>{
    await p.evaluate(({path,text,fail})=>{data[path]=text; window.fail=fail},{path,text,fail})
    await refresh.press('Enter')
    await p.waitForFunction(()=>!document.querySelector('.task-head button')?.disabled &&
      !document.querySelector('#task-status')?.textContent.includes('Reading'))
    await frames()
  }
  let previous=source
  let exact=0, normalized=0, different=0
  await summary.press('Enter')
  await frames()
  for(const [name,text,kind] of [
    ['same',source,'exact'],
    ['CRLF',source.replaceAll('\n','\r\n'),'normalized'],
    ['CR',source.replaceAll('\n','\r'),'normalized'],
    ['no final LF',source.slice(0,-1),'normalized'],
    ['restore LF',source,'normalized'],
    ['two final LF',source+'\n','different'],
    ['evidence',b[path],'different'],
    ['spaces in JSON string',b[path].replace('two  spaces','two spaces'),'different'],
    ['compact',JSON.stringify(JSON.parse(b[path])),'different']
  ]){
    const snapshot={list,files:{...a,[path]:text}}
    const preview=()=>previewTitle(crm,snapshot,{...request,baseText:previous})
    if(kind==='exact'){assert.equal(preview().text,draft.text);exact++}
    else{
      assert.throws(preview,/Stale/)
      if(kind==='normalized')normalized++
      else different++
    }
    await refreshWith(text)
    assert.equal(await rows.count(),2)
    assert.ok(await summary.evaluate(el=>el===document.activeElement))
    assert.equal(await summary.getAttribute('aria-describedby'),'task-status task-comparison')
    const special=kind==='normalized'&&build==='revised'
    const label=kind==='exact'?'Same text in this copy':special?'Newlines changed':'File changed'
    assert.equal(await badge.innerText(),label,name)
    const description=await note.textContent()
    assert.match(description,kind==='exact'?/Refresh checked/:special?/Only newlines changed.*one final newline/:/task file changed/)
    await tab('Enter')
    await frames()
    assert.equal(await row.locator('.msg').innerText(),description)
    const gap=await summary.evaluate(el=>[el.getBoundingClientRect().top-document.querySelector('nav').getBoundingClientRect().bottom,
      innerHeight-el.parentElement.querySelector('.msg').getBoundingClientRect().bottom])
    assert.ok(Math.min(...gap)>=6,JSON.stringify({build,width,name,gap}))
    await compare(previous,kind!=='different')
    previous=text
  }
  for(const fail of ['one','both']){
    await refreshWith(source,fail)
    assert.match(await status.innerText(),/unavailable/)
    assert.equal(await p.locator('.task-list details,.draft-check,#task-comparison').count(),0)
    await refreshWith(source)
    assert.equal(await rows.count(),2)
    assert.equal(await note.count(),0)
    assert.ok(await summary.evaluate(el=>el===document.activeElement))
    await tab('Enter')
    await frames()
  }
  await refreshWith(source,'empty')
  assert.match(await status.innerText(),/^0 open tasks/)
  assert.equal(await note.count(),0)
  await p.reload()
  await summary.waitFor()
  assert.equal(await note.count(),0)
  await summary.press('Enter')
  await frames()
  await compare(draft.text,false)
  await compare(fresh.text,true)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,exact,normalized,different}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
