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
  design:['aa762e23e854ddc9','9196453d8dd89160','be18a59071374748'],
  trial:['a6c6636e46c1fa95','85b5494c9fd238f5','be18a59071374748']
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked){
  const input=copy(folder)
  const {path,other,request}=input
  const trial=build==="trial"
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
  await p.addInitScript(({files,js,css,other})=>{

    window.data={...files}
    window.mode='normal'
    window.calls=0
    window.sg={app:{writable:false},vfs:{
      list:async prefix=>{
        if(!prefix)window.calls++
        if(mode==='badRoot')return null
        if(mode==='badEntry')return [{name:'manifest.json'},{}]
        if(mode==='fallback'&&!prefix)throw Error('use slash')
        if(mode==='badChild'||mode==='emptyChild'){
          const root=other.split('/')[0]
          if(!prefix)return [{name:'manifest.json'},{name:root,dir:true}]
          if(prefix===root+'/')return [{name:'tasks',dir:true}]
          return mode==='badChild'?null:[]
        }
        return ['manifest.json',...Object.keys(data)].map(path=>({path}))
      },
      readText:async path=>{
        if(mode==='offline'&&path===other)throw Error('offline')
        return path==='manifest.json'?JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'}):data[path]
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
  const button=p.locator('.task-head button')
  const status=p.locator('#task-status')
  const summary=row.locator('summary')
  const open=async()=>{
    await summary.press('Enter')
    assert.ok(await row.evaluate(el=>el.open))
  }
  async function checkDelayedFocus(){
    const count=p.locator('[data-stat-view]').first()
    await open()
    await p.evaluate(path=>{
      let resume
      const gate=new Promise(r=>{resume=r})
      window.resume=resume
      delete data[path]
      const original=sg.vfs.list
      sg.vfs.list=async prefix=>{await gate; return original(prefix)}
    },path)
    await button.press('Enter')
    await count.focus()
    const target=await count.getAttribute('data-stat-view')
    await p.evaluate(()=>resume())
    await p.locator('.task-head button:enabled').waitFor()
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.statView),target)
    assert.ok(await p.evaluate(()=>{
      const rect=document.activeElement.getBoundingClientRect()
      return rect.top>=document.querySelector('nav').getBoundingClientRect().bottom && rect.bottom<=innerHeight
    }))
    assert.ok((await status.innerText()).includes('previous task path'))
  }
  async function refresh(mode='normal',data=files){
    await p.evaluate(({mode,data})=>Object.assign(window,{mode,data,calls:0}),{mode,data})
    await button.press('Enter')
    await p.locator('.task-head button:enabled').waitFor()
    const state=await p.evaluate(()=>({
      paused:!taskLoad, calls:window.calls,
      focus:document.activeElement.closest('details')?.dataset.path||document.activeElement.innerText,
      rows:document.querySelectorAll('.task-list details').length,
      badges:document.querySelectorAll('.task-list summary .badge').length,
      fits:document.documentElement.scrollWidth<=innerWidth,
      exposed:document.querySelector('.task-panel').innerHTML.includes('synthetic-note-1')
    }))
    assert.equal(state.exposed,false)
    assert.ok(state.fits)
    if(trial)assert.equal(state.calls,1)
    return {...state,message:await status.innerText()}
  }
  await row.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  if(process.argv.includes('--focus')){
    await checkDelayedFocus()
    assert.deepEqual(errors,[])
    console.log(build,folder,width,linked?'linked':'direct','FOCUS PASS')
    await p.close()
    return
  }
  const r3={...files,[path]:files[path].replace('"r2"','"r3"')}
  assert.throws(()=>previewTitle(crm,{...input,files:r3},request),/Stale/)
  const fresh=previewTitle(crm,{...input,files:r3},{...request,baseText:r3[path]})
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r3')
  await open()
  const changed=await refresh('normal',r3)
  assert.equal(changed.focus,path)
  assert.equal(changed.badges,build==='dev'?0:1)
  assert.equal(await p.evaluate(()=>V.tasks.find(t=>t.id==='t-0042').x_evidence.revision),'r3')
  await open()
  assert.equal((await refresh('normal',r3)).badges,0)
  await open()
  const outage=await refresh('offline')
  assert.ok(outage.paused&&outage.rows===0&&outage.message.includes('unavailable'))
  const retry=await refresh()
  assert.equal(retry.focus,path)
  assert.equal(retry.badges,0)
  for(const mode of ['badRoot','badChild','badEntry','emptyChild']){
    await open()
    const result=await refresh(mode)
    const blocked=trial&&mode!=='emptyChild'
    assert.equal(result.rows,0)
    assert.equal(result.paused,blocked,mode)
    assert.ok(result.message.includes(blocked?'unavailable':'0 open tasks'),mode)
    assert.equal(result.focus,'Refresh tasks')
    const recovered=await refresh('fallback')
    assert.equal(recovered.rows,2)
    assert.equal(recovered.focus,blocked?path:'Refresh tasks')
    assert.equal(recovered.badges,0)
    assert.equal(recovered.paused,false)
  }
  for(const action of ['done','parked','removed','moved','empty']){
    await open()
    const data={...files}
    if(action==='done'||action==='parked'){
      data[path]=JSON.stringify({...JSON.parse(data[path]),stage:action})
    }else{
      delete data[path]
      if(action==='empty')delete data[other]
      if(action==='moved')data[path.replace(folder,folder==='board'?'crm':'board')]=files[path]
    }
    assert.throws(()=>previewTitle(crm,{list:Object.keys(data),files:data},request),/absent|Stale/)
    const result=await refresh('normal',data)
    assert.equal(result.rows,action==='moved'?2:action==='empty'?0:1,action)
    assert.equal(result.focus,'Refresh tasks')
    assert.equal(result.badges,0)
    assert.equal(result.message.includes('previous task path'),trial)
    assert.equal(result.paused,false)
    assert.equal(await button.getAttribute('aria-describedby'),'task-status')
    assert.equal((await refresh()).message.includes('previous task path'),false)
  }
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct','PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  const builds=process.argv.includes('--focus')?['trial']:Object.keys(pins)
  for(const build of builds)for(const folder of ['crm','board'])
    for(const width of [320,390,1366])for(const linked of [false,true])await run(browser,build,folder,width,linked)
}finally{await browser.close()}
