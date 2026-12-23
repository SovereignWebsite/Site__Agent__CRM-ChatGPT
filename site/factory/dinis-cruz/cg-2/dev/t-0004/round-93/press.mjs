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
  grouped:['eccabecc229d5ea3','927347ca8b800019','42d19afbf8184c97'],
  design:['ffb68c2e9bfd63a9','9e0015b975bc07e9','be18a59071374748'],
  fixed:['e2b0ce4b73273f3a','b51e1bf7d1038602','42d19afbf8184c97'],
  current:['ff0b64afd07f8bb8','508f7c6f151cb2cc','be18a59071374748'],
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
  for(let i=100;i<140;i++){
    const id='t-0'+i
    a[folder+'/tasks/'+id+'.json']=JSON.stringify({...JSON.parse(files[path]),id,title:'Review item '+i})
  }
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
  assert.equal(await rows.count(),42)
  const calls=await p.evaluate(()=>window.calls)
  const editor=['fixed','grouped'].includes(build)
  const guarded=['design','grouped'].includes(build)
  const middle=rows.nth(20)
  const details=middle.locator('..')
  const reset=async()=>{
    await p.evaluate(()=>{
      document.activeElement.blur()
      for(const row of document.querySelectorAll('.task-list details[open]'))row.open=false
    })
    await frames()
  }
  const press=async(locator,top,gap)=>{
    await locator.evaluate(el=>el.scrollIntoView({block:'center'}))
    await frames()
    await locator.evaluate((el,{top,gap})=>{
      const rect=el.getBoundingClientRect()
      const edge=document.querySelector('nav').getBoundingClientRect().bottom
      scrollBy(0,top?rect.top-edge-gap:rect.bottom-innerHeight+gap)
    },{top,gap})
    await frames()
    const [x,y,before,hit]=await locator.evaluate((el,top)=>{
      const r=el.getBoundingClientRect()
      const x=r.left+r.width/2,y=top?r.top+2:r.bottom-2
      return [x,y,scrollY,el.contains(document.elementFromPoint(x,y))]
    },top)
    assert.ok(hit,JSON.stringify({width,build,x,y,top,gap}))
    await p.mouse.move(x,y)
    await p.mouse.down()
    await frames()
    const delta=await p.evaluate(()=>scrollY)-before
    await p.mouse.up()
    await frames()
    return delta
  }
  const checks=[]
  for(const control of editor?['title','compare','cancel']:['title']){
    for(const top of [true,false])for(const gap of [0,4,10]){
      await reset()
      let target=middle
      if(control!=='title'){
        await middle.evaluate(el=>el.click())
        await frames()
        await details.locator('button[aria-expanded]').evaluate(el=>el.click())
        await details.locator('textarea').fill('synthetic')
        await p.evaluate(()=>document.activeElement.blur())
        await frames()
        target=details.getByRole('button',{name:control==='compare'?'Compare text':'Cancel',exact:true})
      }
      const delta=await press(target,top,gap)
      const ok=control==='title'?await details.evaluate(el=>el.open):
        (await details.locator('button[aria-expanded]').getAttribute('aria-expanded')==='false'&&
        (control==='cancel'||(await details.locator('[role=status]').textContent()).includes('Include the path')))
      checks.push({control,top,gap,delta,ok})
      if(guarded)assert.ok(ok&&delta===0,JSON.stringify({build,width,control,top,gap,delta,ok}))
    }
  }
  await reset()
  const second=rows.nth(1)
  const pathDraft=p.locator('#draft-check-path textarea')
  if(editor){
    await p.getByRole('button',{name:'Check a draft by path'}).press('Enter')
    await pathDraft.fill('independent')
  }
  await second.press('Enter')
  await frames()
  const secondRow=second.locator('..')
  if(editor){
    await secondRow.locator('button[aria-expanded]').press('Enter')
    await secondRow.locator('textarea').fill('previous')
  }
  await rows.evaluateAll(([a,b])=>{a.click();b.focus();b.click()})
  await frames()
  const selected=await rows.evaluateAll(items=>items.flatMap((el,i)=>el.parentElement.open?[i]:[]))
  assert.ok(await second.evaluate(el=>el===document.activeElement))
  assert.deepEqual(selected,build==='grouped'?[1]:[0])
  if(editor){
    assert.equal(await secondRow.locator('textarea').inputValue(),'')
    assert.equal(await pathDraft.inputValue(),'independent')
  }
  assert.equal(await p.evaluate(()=>window.calls),calls)
  await reset()
  await middle.click()
  await frames()
  assert.ok(await details.evaluate(el=>el.open))
  await refresh.click()
  await middle.waitFor()
  await frames()
  const restored=await middle.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el===document.activeElement&&r.top>=document.querySelector('nav').getBoundingClientRect().bottom+6&&r.bottom<=innerHeight-6
  })
  assert.ok(restored,JSON.stringify({build,width,folder,linked}))
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,width,folder,linked,checks,selected,restored}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true]){
    const builds=process.argv.slice(2)
    await Promise.all((builds.length?builds:Object.keys(pins)).map(build=>run(browser,build,folder,width,linked)))
  }
}finally{await browser.close()}
