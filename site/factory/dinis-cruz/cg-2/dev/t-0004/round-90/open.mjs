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
  expanded:['40e12e31ec333f0d','50ef1099f0b0eb4a','c18206d265befd0b'],
  latest:['ec3fb6ad9384267d','074df7e4b39d5d37','be18a59071374748'],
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
  await p.addInitScript(({a,js,css})=>{
    window.data=a
    window.calls=0
    const vfs={}
    async function list(){
      window.calls++
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      window.calls++
      if(this!==vfs)throw Error('offline')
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
  },{a,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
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
  const editor=['trial','expanded'].includes(build)
  const revised=['latest','expanded','viewer'].includes(build)
  const calls=await p.evaluate(()=>window.calls)
  const gaps=[]
  async function measure(title,key){
    const result=await title.evaluate(el=>{
      const dl=el.parentElement.querySelector('dl')
      const r=el.getBoundingClientRect()
      return {
        focused:document.activeElement===el && el.parentElement.open,
        top:r.top-document.querySelector('nav').getBoundingClientRect().bottom,
        title:innerHeight-r.bottom,
        bottom:innerHeight-dl.getBoundingClientRect().bottom,
        fields:Array.from(dl.querySelectorAll('dd'),node=>node.innerText)
      }
    })
    assert.ok(result.focused)
    assert.equal(result.fields.at(-1),key)
    assert.ok(result.fields.includes(JSON.parse(files[key]).next_step))
    return [result.top,result.title,result.bottom]
  }
  async function select(index,mode){
    const title=rows.nth(index)
    await p.evaluate(()=>scrollTo(0,0))
    if(mode==='click'||mode==='tap'){
      await title.evaluate(el=>el.scrollIntoView({block:'center'}))
      await title[mode]()
    }else{
      await refresh.focus()
      await tab()
      assert.equal(await active(),'Skip to record counts')
      await tab()
      if(editor){
        assert.equal(await active(),'Check a draft by path')
        await tab()
      }
      if(index)await tab()
      assert.ok(await title.evaluate(el=>el===document.activeElement))
      await tab(mode)
    }
    await frames()
    assert.equal(await p.locator('.task-list details[open]').count(),1)
    return title
  }
  for(const [index,key] of [path,other].entries())for(const mode of ['Enter','Space','click','tap']){
    const title=await select(index,mode)
    const opened=await measure(title,key)
    if(revised)assert.ok(Math.min(...opened)>=6,JSON.stringify({build,width,index,mode,opened}))
    let resized=null
    if(mode==='Enter'&&width>320){
      await p.setViewportSize({width:320,height:568})
      await frames()
      resized=await measure(title,key)
      if(build==='expanded'||build==='viewer')assert.ok(Math.min(...resized)>=6,JSON.stringify({build,width,index,resized}))
      await p.setViewportSize(initial)
      await frames()
    }
    gaps.push({index,mode,opened,resized})
    await title.press('Enter')
    await frames()
    assert.equal(await p.locator('.task-list details[open]').count(),0)
  }
  assert.equal(await p.evaluate(()=>window.calls),calls)
  let tall=null
  if(revised&&width===320){
    await p.evaluate(path=>{
      const task=JSON.parse(data[path])
      task.next_step='Long synthetic step. '.repeat(65)
      data[path]=JSON.stringify(task)
    },path)
    await refresh.press('Enter')
    await summary.waitFor()
    await frames()
    const title=await select(0,'Enter')
    tall=await title.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return [box.top-document.querySelector('nav').getBoundingClientRect().bottom,
        innerHeight-box.bottom,innerHeight-el.parentElement.querySelector('dl').getBoundingClientRect().bottom]
    })
    assert.ok(tall[0]>=6&&tall[1]>=6&&tall[2]<0,JSON.stringify(tall))
    const source=row.locator('dd').last()
    await source.scrollIntoViewIfNeeded()
    assert.equal(await source.innerText(),path)
    assert.ok(await source.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  }
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({build,folder,width,linked,gaps,tall}))
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true])
    await Promise.all(Object.keys(pins).filter(name=>!process.argv[2]||name===process.argv[2]).map(build=>run(browser,build,folder,width,linked)))
}finally{await browser.close()}
