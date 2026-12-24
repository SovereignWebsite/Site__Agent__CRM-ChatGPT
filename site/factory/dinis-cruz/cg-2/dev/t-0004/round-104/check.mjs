import * as crm from './dev/crm/model/crm.mjs'
import {captureTask,previewCaptured,compareCaptured} from './title-preview.mjs'
// Chromium, synthetic records, no live host.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const fixed=process.argv[2]==='fixed'
assert.ok(fixed || process.argv[2]==='trial')
const root=process.argv[2]+'/vov'
const read=file=>readFileSync(root+'/'+file,'utf8')
const hash=file=>createHash('sha256').update(read(file)).digest('hex').slice(0,16)
const assets=['crm-ui/index.html','crm-ui/app.js','crm-ui/app.css','loader/index.html'].map(hash)
assert.deepEqual(assets,fixed?['e0cbb186d2476df3','fff6920443af5447','dd40c58342c134d5','0409f435dba4d16d']:
  ['75f0b9790e9823ff','256577820cf13ed9','be18a59071374748','0409f435dba4d16d'])
const js=read('crm-ui/app.js'), css=read('crm-ui/app.css')

const A='alpha001', B='bravo002'
const surfaces=['direct','subvaults/crm-ui/','crm-ui-fallback/']
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(folder,width,surface){
  const original=copy(folder)
  const {files,request,path,other}=original
  const base=captureTask(crm,A,original,path)
  const draft=previewCaptured(crm,A,original,base,request)
  const url=pathToFileURL(root+(surface==='direct'?'/crm-ui':'/loader')+'/index.html').href
  const errors=[]
  async function open(app,records=files){
    const page=await browser.newPage({viewport:{width,height:width===320?568:width===390?844:900}})
    page.setDefaultTimeout(6000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
    await page.addInitScript(({app,records,js,css,surface})=>{
      const manifest={schema:'crm.vault/1',owner:'Example',name:'Example',synthetic:true,
        layout:'board/1',vault_id:'manifest1',vaultId:'manifest2'}
      window.data={'manifest.json':JSON.stringify(manifest),...records}
      window.fail=[]
      window.reads=0
      window.sg={llm:{async chat(){throw Error('unexpected chat')}},app:{writable:false,context:'app',vault_id:'decoy001',...app},vfs:{
        async list(){
          if(window.swapList)window.sg.app.vaultId=window.swapList
          if(window.offline)throw Error('offline')
          return Object.keys(window.data).map(path=>({path,name:path.split('/').pop(),type:'file'}))
        },
        async readText(path){
          window.reads++
          if(window.swap && path==='manifest.json')window.sg.app.vaultId=window.swap
          if(window.fail.includes(path))throw Error('offline')
          return window.data[path]
        }
      },async loadCss(path){
        if(path!==surface+'app.css')throw Error('link unavailable')
        document.head.append(Object.assign(document.createElement('style'),{textContent:css}))
      },async loadJs(path){
        if(path!==surface+'app.js')throw Error('link unavailable')
        document.body.append(Object.assign(document.createElement('script'),{textContent:js}))
      }}
    },{app,records,js,css,surface})
    await page.goto(url)
    return page
  }
  async function inspect(page,expected,count=2){
    await page.waitForFunction(()=>document.querySelector('#task-status') &&
      !document.querySelector('.task-head button').disabled &&
      !document.querySelector('#task-status').textContent.includes('Reading'))
    const result=await page.evaluate(()=>({
      from:window.__crmUiFrom||'direct',id:V.vault_id, total:V.tasks.length,
      status:document.querySelector('#task-status').textContent,
      leaked:JSON.stringify(window.__crmView||{}).includes('alpha001')
    }))
    assert.equal(result.from,surface)
    assert.equal(result.id,expected)
    assert.equal(result.total,count)
    assert.equal(result.leaked,false)
    assert.match(result.status,count?/^2 open/:/^Task total unavailable/)
    return result.id
  }
  // Only for this synthetic pair. Never export real loaded file contents.
  const current=page=>page.evaluate(()=>{
    if(taskIssues || !V.vault_id || V.vault_id!==window.sg.app.vaultId)return null
    const list=ALL.map(item=>item.path).filter(path=>/^(board|crm)\/tasks\//.test(path))
    return {id:V.vault_id,list,files:Object.fromEntries(list.map(path=>[path,RAWTEXT[path]]))}
  })
  const refresh=page=>page.locator('.task-head button').press('Enter')
  const page=await open({vaultId:A})
  const first=await inspect(page,A)
  assert.deepEqual(captureTask(crm,first,await current(page),path),base)
  for(const fail of [[other],[path,other]]){
    await page.evaluate(list=>{window.fail=list},fail)
    await refresh(page)
    await inspect(page,A,0)
    assert.equal(await current(page),null)
  }
  await page.evaluate(({path,text})=>{
    window.fail=[]
    window.data[path]=text
  },{path,text:files[path].replace('r2','r3')})
  await refresh(page)
  const id=await inspect(page,A)
  const changed=await current(page)
  assert.throws(()=>previewCaptured(crm,id,changed,base,request),/Stale/)
  await page.reload()
  await inspect(page,A)
  const button=page.locator('.task-head button')
  const status=page.locator('#task-status')
  const notice=page.locator('#ask-task-state')
  const retry='Refresh to try again.'
  const reopen='The data vault changed. Close this viewer and reopen the intended vault.'
  const checkBlocked=async(focused)=>{
    const message=await status.textContent()
    assert.ok(message.startsWith('Task total unavailable.'))
    assert.ok(message.endsWith(fixed?reopen:retry),message)
    assert.equal(await notice.textContent(),'Task proposals paused. '+
      (fixed?reopen:'Refresh tasks on Overview before asking for a draft.'))
    assert.equal(await notice.evaluate(el=>el.hidden),false)
    assert.equal(await page.locator('.task-list summary').count(),0)
    assert.equal(await page.evaluate(()=>taskIssues===-1 && taskLoad===null),true)
    assert.equal(await current(page),null)
    assert.equal(await button.getAttribute('aria-disabled'),fixed?'true':null)
    if(focused){
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      const visible=await button.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return el===document.activeElement && r.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
          r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth && document.documentElement.scrollWidth<=innerWidth
      })
      assert.ok(visible,folder+' '+width+' '+surface)
    }
  }
  // A temporary failure of both root aliases should still allow retry.
  await page.evaluate(()=>{window.offline=true})
  await refresh(page)
  assert.ok((await status.textContent()).endsWith(retry))
  assert.equal(await button.getAttribute('aria-disabled'),null)
  await page.evaluate(()=>{window.offline=false})
  await refresh(page)
  await inspect(page,A)

  await page.evaluate(b=>{window.swap=b},B)
  await refresh(page)
  await checkBlocked(true)
  const reads=await page.evaluate(()=>window.reads)
  await page.keyboard.press('Enter')
  await checkBlocked(true)
  if(fixed){
    // Restoring the ID string does not prove the old frame is safe to use.
    await page.evaluate(a=>{window.swap=null;window.sg.app.vaultId=a},A)
    await page.keyboard.press('Space')
    await button.evaluate(el=>el.click())
    await checkBlocked(true)
    assert.equal(await page.evaluate(()=>window.reads),reads)
    await page.locator('nav [data-view="people"]').press('Enter')
    await page.locator('nav [data-view="overview"]').press('Enter')
    await checkBlocked(false)
    await page.reload()
    await inspect(page,A)
    const before=await page.evaluate(()=>window.reads)
    await page.evaluate(b=>{window.swapList=b},B)
    await refresh(page)
    await checkBlocked(true)
    assert.equal(await page.evaluate(()=>window.reads),before)
  }
  await page.close()

  const same=copy(folder)
  same.files[path]=draft.text
  for(const vaultId of [A,B]){
    const reopened=await open({vaultId},same.files)
    const actual=await inspect(reopened,vaultId)
    const loaded=await current(reopened)
    assert.equal(loaded.files[path],draft.text)
    const compare=()=>compareCaptured(crm,actual,loaded,draft)
    if(vaultId===A)assert.equal(compare(),'same text')
    else assert.throws(compare,/Different source/)
    await reopened.close()
  }
  // Check the alternate spelling alone, a malformed ID and a preview on one width.
  if(width===390)for(const app of [{},{vaultId:'bad id'},{context:'preview',vaultId:A}]){
    const unknown=await open(app)
    await inspect(unknown,null)
    assert.equal(await current(unknown),null)
    await unknown.close()
  }
  assert.deepEqual(errors,[])
  return {folder,width,surface,recovery:fixed?'reopen':'retry loop'}
}
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366]){
    const rows=await Promise.all(surfaces.map(surface=>run(folder,width,surface)))
    for(const row of rows)console.log(JSON.stringify(row))
  }
}finally{await browser.close()}
