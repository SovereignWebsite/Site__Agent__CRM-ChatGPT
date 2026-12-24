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
const trial=process.argv[2]==='trial'
assert.ok(trial || process.argv[2]==='dev')
const root=process.argv[2]+'/vov'
const read=file=>readFileSync(root+'/'+file,'utf8')
const hash=file=>createHash('sha256').update(read(file)).digest('hex').slice(0,16)
const assets=['crm-ui/index.html','crm-ui/app.js','crm-ui/app.css','loader/index.html'].map(hash)
assert.deepEqual(assets,trial?['75f0b9790e9823ff','256577820cf13ed9','be18a59071374748','0409f435dba4d16d']:['de205268de8dd082','b7d544507f64096f','be18a59071374748','0409f435dba4d16d'])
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
      window.sg={app:{writable:false,context:'app',vault_id:'decoy001',...app},vfs:{
        async list(){
          return Object.keys(window.data).map(path=>({path,name:path.split('/').pop(),type:'file'}))
        },
        async readText(path){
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
    assert.equal(result.id,trial?expected:null)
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
  if(trial)assert.deepEqual(captureTask(crm,first,await current(page),path),base)
  else assert.throws(()=>captureTask(crm,first,original,path),/Invalid source/)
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
  if(trial)assert.throws(()=>previewCaptured(crm,id,changed,base,request),/Stale/)
  await page.reload()
  await inspect(page,A)
  if(trial){
    await page.evaluate(b=>{window.swap=b},B)
    await refresh(page)
    assert.match(await page.locator('#task-status').innerText(),/^Task total unavailable/)
    assert.equal(await page.locator('.task-list summary').count(),0)
    assert.equal(await page.evaluate(()=>taskIssues),-1)
    assert.equal(await current(page),null)
    await refresh(page)
    assert.match(await page.locator('#task-status').innerText(),/^Task total unavailable/)
    assert.equal(await current(page),null)
    // The old model can remain cached on error. Never use it as a fresh read.
  }
  await page.close()

  const same=copy(folder)
  same.files[path]=draft.text
  for(const vaultId of [A,B]){
    const reopened=await open({vaultId},same.files)
    const actual=await inspect(reopened,vaultId)
    const loaded=await current(reopened)
    if(trial)assert.equal(loaded.files[path],draft.text)
    const compare=()=>compareCaptured(crm,actual,loaded,draft)
    if(trial&&vaultId===A)assert.equal(compare(),'same text')
    else assert.throws(compare,trial?/Different source/:/Unknown source/)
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
  return {folder,width,surface,model:trial?'identified':'unknown'}
}
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366]){
    const rows=await Promise.all(surfaces.map(surface=>run(folder,width,surface)))
    for(const row of rows)console.log(JSON.stringify(row))
  }
}finally{await browser.close()}
