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
  trial:['613cd58ccb75ef51','1cc5601c282f6072','e325f270ba17aad6'],
  design:['c0fa6c1f0118b9ab','875ad831ff3bb782','65ce762dee1aefd7'],
  guard:['2a3aac41c9885774','28d17c226de379b5','b71421e56cf1a29e']
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked){
  const input=copy(folder)
  const {path,other,request}=input
  const guarded=build==="guard"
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
  const a={...files}
  for(let n=50;n<57;n++){
    const id='t-00'+n
    a[folder+'/tasks/'+id+'.json']=JSON.stringify({...JSON.parse(files[path]),id,title:'Synthetic '+n})
  }
  const b={...a,[path]:files[path].replace('"r2"','"r3"')}
  const list=Object.keys(a)
  const draft=previewTitle(crm,{files:a,list},request)
  assert.throws(()=>previewTitle(crm,{files:b,list},request),/Stale/)
  const fresh=previewTitle(crm,{files:b,list},{...request,baseText:b[path]})
  const reopen={...b,[path]:fresh.text}
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r3')
  const copyText=(name,text)=>name+'\n'+JSON.stringify(JSON.parse(text),null,2)
  await p.addInitScript(({a,reopen,other,js,css})=>{
    const data=performance.getEntriesByType('navigation')[0]?.type==='reload'?reopen:a
    window.fail=false
    const vfs={}
    async function list(){
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      if(this!==vfs||window.fail&&path===other)throw Error('offline')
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
  const open=async()=>{await summary.press('Enter');await row.locator('dl').waitFor()}
  const toggle=row.getByRole('button',{name:'Compare a draft'})
  const field=row.locator('textarea')
  const result=row.locator('[role=status]')
  async function visible(end){
    assert.ok(await end.evaluate(el=>{
      const start=document.activeElement.getBoundingClientRect()
      const menu=document.getElementById('nav').getBoundingClientRect()
      return start.top>=menu.bottom && el.getBoundingClientRect().bottom<=innerHeight
    }), 'Focus or result obscured')
  }
  async function compare(text,expected){
    await toggle.press('Enter')
    assert.ok(await field.evaluate(el=>el===document.activeElement))
    await visible(field)
    assert.equal(await field.inputValue(),'')
    await field.fill(text)
    assert.equal(await result.innerText(),'')
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(()=>document.activeElement.innerText),'Compare text')
    await visible(row.getByRole('button',{name:'Compare text'}))
    await p.keyboard.press('Enter')
    assert.ok((await result.innerText()).includes(expected),expected)
    await visible(result)
    assert.equal(await field.inputValue(),'')
    assert.ok(await toggle.evaluate(el=>el===document.activeElement))
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  if(guarded){
    await p.getByRole('button',{name:'Retry vault read'}).waitFor()
    assert.equal(await rows.count(),0)
    assert.ok(await p.evaluate(()=>!taskLoad))
  }else{
    await summary.waitFor()
    if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
    assert.equal(await rows.count(),9)
    await open()
    await refresh.press('Enter')
    await summary.locator('.badge').waitFor()
    assert.ok((await summary.innerText()).includes('Same text in this copy'))
    assert.equal(await p.evaluate(()=>V.tasks.find(t=>t.id==='t-0042').x_evidence.revision),'r2')
    await open()
    if(build==='trial')await compare(copyText(path,draft.text),'Text differs')
    await p.reload()
    await summary.waitFor()
    assert.equal(await summary.innerText(),request.title)
    assert.equal(await summary.locator('.badge').count(),0)
    assert.deepEqual(await p.evaluate(()=>V.tasks.find(t=>t.id==='t-0042')),JSON.parse(fresh.text))
    await open()
    if(build==='trial'){
      await compare(copyText(path,draft.text),'Text differs')
      await compare(copyText(path,fresh.text),'matches this copy')
      await compare(copyText(other,fresh.text),'Different path')
      await compare('incomplete','Include the path')
      await compare(path+'\n'+fresh.text.replace('two  spaces','two spaces'),'Text differs')
      await compare(path+'\n'+fresh.text.replace(/\n/g,'\r\n'),'matches this copy')
      await toggle.press('Enter')
      await field.fill('synthetic-unsubmitted')
      assert.ok(await p.evaluate(()=>!JSON.stringify(window.__crmView).includes('synthetic-unsubmitted')))
      await p.keyboard.press('Escape')
      assert.equal(await field.inputValue(),'')
      await toggle.press('Enter')
      await field.fill('synthetic-unsubmitted')
      await summary.press('Enter')
      await p.waitForFunction(()=>document.querySelector('.draft-check textarea').value==='')
      await open()
      await compare(copyText(path,fresh.text),'matches this copy')
    }
    await p.evaluate(()=>window.fail=true)
    await refresh.press('Enter')
    await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
    assert.equal(await rows.count(),0)
    assert.equal(await p.locator('.draft-check').count(),0)
    await p.evaluate(()=>window.fail=false)
    await refresh.press('Enter')
    await summary.waitFor()
    assert.equal(await rows.count(),9)
    assert.equal(await summary.locator('.badge').count(),0)
    assert.equal(await p.locator('.draft-check').count(),0)
  }
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct','PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
