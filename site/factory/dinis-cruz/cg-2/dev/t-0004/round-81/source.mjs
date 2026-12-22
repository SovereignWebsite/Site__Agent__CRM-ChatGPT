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
  retry:['449a5bd9dccc720f','62d3deed63266a10','be18a59071374748'],
  design:['c7d28bba81a9f01b','230df5e7c533003b','b71421e56cf1a29e'],
  guard:['2a3aac41c9885774','28d17c226de379b5','b71421e56cf1a29e']
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked,phase){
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
  const sample=JSON.parse(files[path])
  function extra(n){
    const id='t-'+String(n).padStart(4,'0')
    return {[folder+'/tasks/'+id+'.json']:JSON.stringify({...sample,id,title:'Synthetic '+n})}
  }
  // The viewer starts eight parallel reads. Queue the original pair after that wave.
  const prefix=Object.assign({},...Array.from({length:7},(_,i)=>extra(50+i)))
  const a={...prefix,...files}
  const b={...a,[path]:files[path].replace('"r2"','"r3"'),...extra(60)}
  assert.throws(()=>previewTitle(crm,{files:b,list:Object.keys(b)},request),/Stale/)
  assert.equal(JSON.parse(previewTitle(crm,{files:b,list:Object.keys(b)},
    {...request,baseText:b[path]}).text).x_evidence.revision,'r3')
  await p.addInitScript(({a,b,phase,js,css})=>{
    window.arm=()=>{
      window.waiting=false
      window.calls=0
      window.readB=0
      window.gate=new Promise(resolve=>{window.release=resolve})
    }
    function adapter(name,records){
      const files={'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,
        name,owner:'Example',confidential:false,layout:'board/1'}),...records}
      return {
        async list(){
          if(window.fail)throw Error('fixture unavailable')
          window.calls++
          if(phase==='list'&&window.gate){window.waiting=true;await window.gate}
          return Object.entries(files).map(([path,value])=>({path,name:path.split('/').pop(),type:'file',size:value.length}))
        },
        async readText(path){
          if(name==='B')window.readB++
          if(phase==='files'&&window.gate){window.waiting=true;await window.gate}
          return files[path]
        }
      }
    }
    window.fail=true
    window.freshA=()=>adapter('A',a)
    window.freshB=()=>adapter('B',b)
    window.sg={app:{writable:false},vfs:freshA(),loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{a,b,phase,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const retry=p.getByRole('button',{name:'Retry vault read'})
  const refresh=p.getByRole('button',{name:'Refresh tasks'})
  const rows=p.locator('.task-list summary')
  const state=()=>p.evaluate(()=>({
    active:document.activeElement.innerText,paused:!taskLoad,demo:DEMO_MODE,
    ask:!document.querySelector('#ask-toggle').disabled,
    count:document.querySelectorAll('.task-list summary').length,
    status:document.querySelector('#task-status')?.textContent,
    name:V?.manifest?.name,revision:V?.tasks.find(t=>t.id==='t-0042')?.x_evidence.revision,
    reads:window.readB
  }))
  async function interrupt(control,kind){
    await p.evaluate(()=>{window.fail=false;window.arm()})
    await control.press('Enter')
    await p.waitForFunction(()=>window.waiting)
    if(kind==='loss')await p.keyboard.press('Space')
    assert.equal(await p.evaluate(()=>window.calls),1)
    assert.ok((await state()).paused)
    await p.evaluate(kind=>{
      if(kind==='loss'){window.saved=window.sg;delete window.sg}
      if(kind==='adapter')window.sg.vfs=window.freshB()
      if(kind==='methods')Object.assign(window.sg.vfs,window.freshB())
      const resolve=window.release
      window.gate=null
      resolve()
    },kind)
    await p.waitForFunction(()=>
      (document.querySelector('.task-head button:not(:disabled):not([aria-disabled])') ||
       (typeof taskLoad!=='undefined' && !!taskLoad)))
    return state()
  }
  await retry.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  const lost=await interrupt(retry,'loss')
  assert.equal(lost.demo,false)
  if(build==='retry'){
    assert.equal(lost.ask,true)
    assert.equal(lost.count,0)
    assert.equal(lost.paused,false)
  }else{
    assert.equal(lost.active,'Retry vault read')
    assert.equal(lost.ask,false)
    assert.equal(lost.paused,true)
    await p.evaluate(()=>window.sg=window.saved)
    await retry.press('Enter')
    await refresh.waitFor()
    assert.equal((await state()).active,'Refresh tasks')
    assert.equal(await rows.count(),9)
    for(const kind of ['adapter','methods']){
      const result=await interrupt(refresh,kind)
      if(guarded){
        assert.ok(result.paused&&result.status.includes('unavailable'))
        assert.equal(result.count,0)
        assert.equal(result.reads,0)
        assert.equal(result.revision,'r2')
      }else{
        assert.ok(!result.paused)
        assert.equal(result.count,9)
        assert.equal(result.name,phase==='files'?'A':'B')
        assert.equal(result.revision,'r3')
        assert.equal(result.reads,phase==='files'?2:10)
      }
      await refresh.press('Enter')
      await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===10)
      const recovered=await state()
      assert.ok(!recovered.paused&&recovered.name==='B'&&recovered.revision==='r3')
      await p.evaluate(()=>window.sg.vfs=window.freshA())
      await refresh.press('Enter')
      await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===9)
      assert.equal((await state()).revision,'r2')
    }
  }
  assert.deepEqual(errors,[])
  console.log(build,folder,width,linked?'linked':'direct',phase,'PASS')
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366])
    for(const linked of [false,true])for(const phase of ['list','files'])
      await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked,phase)))
}finally{await browser.close()}
