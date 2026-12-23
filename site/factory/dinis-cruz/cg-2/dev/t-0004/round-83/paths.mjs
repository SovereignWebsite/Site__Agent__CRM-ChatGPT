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
  design:['b79a647113155240','31bcaa1a2e5cfdb6','65bcaf865379c262'],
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
    window.data=performance.getEntriesByType('navigation')[0]?.type==='reload'?reopen:a
    window.fail=false; window.calls=0
    const vfs={}
    async function list(){
      window.calls++
      if(window.fail==='missingList')return null
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      window.calls++
      if(this!==vfs||window.fail==='both'||window.fail==='one'&&path===other)throw Error('offline')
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
  const editor=row.locator('.draft-check')
  const global=p.locator('.task-panel > .draft-check')
  const cdp=await p.context().newCDPSession(p)
  async function focused(){
    const {nodes}=await cdp.send('Accessibility.getFullAXTree')
    const node=nodes.find(n=>n.role.value==='button'&&n.properties?.some(a=>a.name==='focused'&&a.value.value))
    assert.ok(node,'expected button focus')
    return {name:node.name.value,description:node.description?.value||''}
  }
  async function exercise(box,text,expected){
    const toggle=box.locator(':scope > button')
    const field=box.locator('textarea')
    const calls=await p.evaluate(()=>window.calls)
    await toggle.press('Enter')
    assert.equal(await field.inputValue(),'')
    await field.fill(text)
    await p.keyboard.press('Tab')
    assert.equal((await focused()).name,'Compare text')
    await p.keyboard.press('Enter')
    const result=box.locator('[role=status]')
    const message=await result.innerText()
    assert.ok(message.includes(expected),message)
    const ax=await focused()
    assert.equal(ax.description,message)
    assert.equal(await field.inputValue(),'')
    assert.equal(await p.evaluate(()=>window.calls),calls)
    assert.ok(await result.evaluate(el=>
      document.activeElement.getBoundingClientRect().top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
      el.getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
    ),'obscured '+message)
    return message
  }
  async function reloadList(data,fail=false){
    await p.evaluate(({data,fail})=>Object.assign(window,{data,fail}),{data,fail})
    await refresh.press('Enter')
    await p.locator('.task-head button:enabled').waitFor()
    assert.equal(await p.evaluate(()=>!taskLoad),!!fail)
    if(fail){
      assert.equal(await rows.count(),0)
      assert.equal(await global.count(),0)
      assert.ok((await p.locator('#task-status').innerText()).includes('unavailable'))
    }
  }
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await summary.press('Enter')
  const toggle=editor.getByRole('button',{name:/Compare a draft/})
  const field=editor.locator('textarea')
  await toggle.press('Enter')
  await field.fill('synthetic-unsubmitted')
  await p.keyboard.press('Shift+Tab')
  assert.ok((await focused()).name.includes('Compare a draft'))
  await p.keyboard.press('Escape')
  const old=build==='trial'
  assert.equal(await field.inputValue(),old?'synthetic-unsubmitted':'')
  assert.equal(await toggle.getAttribute('aria-expanded'),String(old))
  assert.equal((await focused()).description,'')
  assert.ok(await p.evaluate(()=>!JSON.stringify(window.__crmView).includes('synthetic-unsubmitted')))
  if(!old){
    await p.reload()
    await summary.waitFor()
    await summary.press('Enter')
    await exercise(editor,copyText(path,draft.text),'Text differs')
    await exercise(editor,copyText(path,fresh.text),'matches this copy')
    assert.ok((await focused()).name.includes('t-0042'))
  }
  if(build==='stacked'){
    const task=JSON.parse(fresh.text)
    const closed={...task,stage:'done'}
    const done=JSON.stringify(closed,null,2)
    const parked=JSON.stringify({...task,stage:'parked'},null,2)
    const match=copyText(path,done)
    const moved=path.replace(folder,folder==='board'?'crm':'board')
    const sibling=files[other]
    await exercise(global,copyText(path,fresh.text),'Open in this copy. Draft text matches')
    await reloadList({[path]:done})
    assert.equal(await rows.count(),0)
    await exercise(global,match,'Done in this copy. Draft text matches')
    await exercise(global,match.replace('"r3"','"r2"'),'Done in this copy. Text differs')
    await exercise(global,'manifest.json\n{}','Use a flat task path')
    await exercise(global,path.replace('.json','/note.json')+'\n{}','Use a flat task path')
    await reloadList({[path]:parked})
    await exercise(global,copyText(path,parked),'Parked in this copy. Draft text matches')
    await reloadList({[moved]:done})
    await exercise(global,match,'No current task')
    await reloadList({[path]:JSON.stringify({...closed,deleted:{at:request.at,by:task.owner}})})
    await exercise(global,match,'No current task')
    await reloadList({})
    await exercise(global,match,'No current task')
    await global.locator(':scope > button').press('Enter')
    const retained=await global.locator('textarea').elementHandle()
    await global.locator('textarea').fill('synthetic-unsubmitted')
    for(const fail of ['one','both','missingList'])await reloadList({[path]:done,[other]:sibling},fail)
    assert.equal(await retained.evaluate(t=>t.value),'')
    await reloadList({[path]:done,[other]:sibling})
    assert.equal(await rows.count(),1)
    assert.equal(await global.locator('[role=status]').innerText(),'')
    await exercise(global,match,'Done in this copy. Draft text matches')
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
