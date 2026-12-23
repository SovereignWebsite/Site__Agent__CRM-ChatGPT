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
  viewer:['bf8448179dd388fa','4511f0cb0106f20d','be18a59071374748'],
  current:['ff0b64afd07f8bb8','508f7c6f151cb2cc','be18a59071374748'],
  only:['c2016da9598d6ba6','cca15018a463994a','3228dbd2e19daa6b'],
  editor:['c0545c0afcea2ffe','6e8295348bf8cac4','3228dbd2e19daa6b'],
  trial:['d13e3b9f432dc521','84a3ee11de2bdd37','42d19afbf8184c97'],
  fixed:['e2b0ce4b73273f3a','b51e1bf7d1038602','42d19afbf8184c97'],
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
  a[path]=JSON.stringify({...JSON.parse(a[path]),next_step:'Check this entry against the source. '.repeat(180)})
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
  const editor=!['viewer','current'].includes(build)
  const corrected=['current','trial','fixed'].includes(build)
  const calls=await p.evaluate(()=>window.calls)
  const retained={}
  const field=row.locator('textarea')
  const toggle=row.locator('button[aria-expanded]')
  const verdict=row.locator('[role=status]')
  const independent=p.locator('#draft-check-path textarea')
  const block=path+'\n'+a[path]
  if(editor){
    await p.getByRole('button',{name:'Check a draft by path'}).press('Enter')
    await independent.fill(other+'\n'+a[other])
  }
  const cleared=async()=>await field.inputValue()===''&&await verdict.textContent()===''&&
    await toggle.getAttribute('aria-expanded')==='false'
  const enterDraft=async submit=>{
    await toggle.press('Enter')
    await field.fill(block)
    if(submit){
      await tab()
      await tab('Enter')
      assert.match(await verdict.textContent(),/matches this copy/)
    }
    await summary.focus()
  }
  const gaps=[]
  for(const key of ['Enter','Space']){
    await summary.press('Enter')
    await frames()
    if(editor)await enterDraft(key==='Space')
    await summary.evaluate(el=>el.parentElement.querySelector('dd:last-child').scrollIntoView({block:'end'}))
    await frames()
    assert.ok(await summary.evaluate(el=>el===document.activeElement&&el.parentElement.open&&
      el.getBoundingClientRect().bottom<document.querySelector('nav').getBoundingClientRect().bottom))
    await tab(key)
    await frames()
    const [focused,above,below]=await summary.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return [el===document.activeElement&&!el.parentElement.open,
        r.top-document.querySelector('nav').getBoundingClientRect().bottom,innerHeight-r.bottom]
    })
    assert.ok(focused)
    if(corrected)assert.ok(Math.min(above,below)>=6,JSON.stringify({build,width,above,below}))
    gaps.push([above,below])
    if(editor)assert.ok(await cleared())
  }
  if(editor){
    // Two activations in a single JS task deliberately coalesce the toggle.
    // This does not estimate how often a physical double tap would do so.
    for(const kind of ['paste','verdict']){
      await summary.press('Enter')
      await frames()
      await enterDraft(kind==='verdict')
      await summary.evaluate(el=>{
        window.observed=[]
        el.parentElement.addEventListener('toggle',event=>observed.push([event.oldState,event.newState]),{once:true})
        el.click()
        el.click()
      })
      await frames()
      assert.deepEqual(await p.evaluate(()=>observed),[['open','open']])
      assert.ok(await summary.evaluate(el=>el===document.activeElement&&el.parentElement.open))
      retained[kind]=!(await cleared())
      if(build==='fixed'||build==='only')assert.ok(!retained[kind])
      else if(kind==='paste')assert.equal(await field.inputValue(),block)
      else assert.match(await verdict.textContent(),/matches this copy/)
      await tab('Enter')
      await frames()
      assert.ok(await cleared())
      assert.equal(await independent.inputValue(),other+'\n'+a[other])
    }
  }
  // A delayed close must not steal focus from record counts.
  await summary.press('Enter')
  await frames()
  await summary.evaluate(el=>{el.click();document.querySelector('.record-counts').focus()})
  await frames()
  assert.ok(await p.locator('.record-counts').evaluate(el=>el===document.activeElement))
  assert.equal(await p.evaluate(()=>window.calls),calls)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,gaps,retained}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true]){
    const builds=process.argv[2]?[process.argv[2]]:Object.keys(pins)
    for(let i=0;i<builds.length;i+=2)
      await Promise.all(builds.slice(i,i+2).map(build=>run(browser,build,folder,width,linked)))
  }
}finally{await browser.close()}
