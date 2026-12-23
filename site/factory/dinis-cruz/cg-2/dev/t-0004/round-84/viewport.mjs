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
  resized:['a33052db4f9d3436','c9212c1180ca9937','65bcaf865379c262'],
  design:['af296c258b8de957','d0308defe15edc45','65bcaf865379c262'],
  stacked:['67dd8ab121656bb4','33e14691051ccf32','6f89333a0044ee80']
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
    window.data=performance.getEntriesByType('navigation')[0]?.type==='reload'?reopen:a
    window.fail=false; window.calls=0
    const vfs={}
    async function list(){
      window.calls++
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      window.calls++
      if(this!==vfs||window.fail==='one'&&path===other)throw Error('offline')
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
  const global=p.getByRole('button',{name:'Check a draft by path'})
  const cdp=await p.context().newCDPSession(p)
  const initial=p.viewportSize()
  const short={width,height:width===320?336:width===390?400:460}
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))))
  const tab=key=>p.keyboard.press(key||'Tab')
  const active=()=>p.evaluate(()=>document.activeElement.innerText)
  const focusDescription=async()=>{
    const {nodes}=await cdp.send('Accessibility.getFullAXTree')
    const focus=nodes.find(n=>n.role.value==='button'&&n.properties?.some(a=>a.name==='focused'&&a.value.value))
    assert.ok(focus)
    return focus.description?.value||''
  }
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await rows.count(),9)
  await refresh.focus()
  await tab()
  assert.equal(await active(),'Skip to record counts')
  let tabs=1
  while(++tabs<=14){
    await tab()
    if(await active()==='Check a draft by path')break
  }
  assert.equal(tabs,build==='stacked'?11:2)
  const positions=[]
  async function shrink(toggle,field){
    await toggle.press('Enter')
    await field.fill(copyText(path,draft.text))
    await field.evaluate(el=>el.setSelectionRange(12,19))
    await frames()
    assert.ok(await field.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.top>=document.getElementById('nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
    }), 'editor should start in view')
    await p.setViewportSize(short)
    await frames()
    const view=await field.evaluate(el=>{
      const r=el.getBoundingClientRect(), menu=document.getElementById('nav').getBoundingClientRect()
      return {fits:r.top>=menu.bottom&&r.bottom<=innerHeight,top:r.top,bottom:r.bottom,
        focus:el===document.activeElement,range:[el.selectionStart,el.selectionEnd]}
    })
    assert.ok(view.focus)
    assert.deepEqual(view.range,[12,19])
    assert.equal(await field.inputValue(),copyText(path,draft.text))
    positions.push(view.fits?'inside':'clipped')
    if(build==='resized')assert.ok(view.fits,JSON.stringify(view))
    await tab('Shift+Tab')
    await tab('Escape')
    assert.equal(await field.inputValue(),'')
    assert.equal(await toggle.getAttribute('aria-expanded'),'false')
    assert.equal(await focusDescription(),'')
    await p.setViewportSize(initial)
    await frames()
  }
  const field=p.locator('#draft-check-path textarea')
  await shrink(global,field)
  await summary.press('Enter')
  await shrink(row.getByRole('button',{name:/Compare a draft/}),row.locator('textarea'))
  await p.reload()
  await global.waitFor()
  for(const [text,want] of [[draft.text,'Text differs'],[fresh.text,'matches this copy']]){
    const calls=await p.evaluate(()=>window.calls)
    await global.press('Enter')
    await field.fill(copyText(path,text))
    await tab()
    assert.equal(await active(),'Compare text')
    await tab('Enter')
    const result=await p.locator('#draft-check-path-result').innerText()
    assert.ok(result.includes(want),result)
    if(build!=='stacked'){
      const stage=crm.TASK_STAGES.find(s=>s.id===JSON.parse(reopen[path]).stage).name
      assert.ok(result.startsWith('t-0042 · '+stage+'. '),result)
    }
    assert.equal(await focusDescription(),result)
    assert.equal(await field.inputValue(),'')
    assert.equal(await p.evaluate(()=>window.calls),calls)
  }
  // An interrupted comparison must not return to a previous paste or verdict.
  await global.press('Enter')
  await field.fill('synthetic-unsubmitted')
  const saved=await field.elementHandle()
  await p.evaluate(()=>window.fail='one')
  await refresh.press('Enter')
  await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
  assert.equal(await saved.evaluate(el=>el.value),'')
  assert.equal(await global.count(),0)
  assert.ok(await p.evaluate(()=>!taskLoad))
  await p.evaluate(()=>window.fail=false)
  await refresh.press('Enter')
  await global.waitFor()
  assert.equal(await field.inputValue(),'')
  assert.equal(await p.locator('#draft-check-path-result').innerText(),'')
  assert.equal(await rows.count(),9)
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct',tabs,...positions,'PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
