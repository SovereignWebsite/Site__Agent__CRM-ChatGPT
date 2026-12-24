// Chromium, synthetic records, no live host. Pass a VoV build directory.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const [root,mode]=process.argv.slice(2)
assert.ok(root&&['baseline','round98','check','observe'].includes(mode),'Usage: node counts.mjs <vov-directory> baseline|round98|check|observe')
const read=file=>readFileSync(root+'/'+file,'utf8')
const hash=file=>createHash('sha256').update(read(file)).digest('hex').slice(0,16)
const assets=['crm-ui/index.html','crm-ui/app.js','crm-ui/app.css','loader/index.html'].map(hash)
if(mode==='baseline')assert.deepEqual(assets,['de205268de8dd082','b7d544507f64096f','be18a59071374748','0409f435dba4d16d'])
if(mode==='round98')assert.deepEqual(assets,['9f567abe344bfa20','7f7cc1eda8eb392c','7ec5a260c17e5785','0409f435dba4d16d'])
const js=read('crm-ui/app.js'), css=read('crm-ui/app.css')
async function run(browser,folder,width,linked){
  const {files,path}=copy(folder)
  // Give both edges enough scroll range without changing layout or styles.
  for(let i=100;i<124;i++){
    const id='t-0'+i
    files[folder+'/tasks/'+id+'.json']=JSON.stringify({...JSON.parse(files[path]),id,title:'Review item '+i})
  }
  const url=pathToFileURL(root+(linked?'/loader/index.html':'/crm-ui/index.html')).href
  const page=await browser.newPage({hasTouch:true,viewport:{width,height:width===320?568:width===390?844:900}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.addInitScript(({files,js,css})=>{
    files['manifest.json']=JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Example',synthetic:true,layout:'board/1',...Object.fromEntries(Array.from({length:20},(_,i)=>['example'+i,'Synthetic']))})
    window.calls=0
    window.sg={app:{writable:false},vfs:{
      async list(){window.calls++;return Object.keys(files).map(path=>({path,name:path.split('/').pop(),type:'file'}))},
      async readText(path){window.calls++;if(!Object.hasOwn(files,path))throw Error('missing');return files[path]}
    },async loadCss(path){
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      document.head.append(Object.assign(document.createElement('style'),{textContent:css}))
    },async loadJs(path){
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      document.body.append(Object.assign(document.createElement('script'),{textContent:js}))
    }}
  },{files,js,css})
  await page.goto(url)
  const first=page.locator('[data-stat-view="people"]')
  const view=()=>page.locator('nav [aria-current="page"]').getAttribute('data-view')
  const frames=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  await first.waitFor()
  if(linked)assert.equal(await page.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await page.locator('.task-list summary').count(),26)
  const reads=await page.evaluate(()=>window.calls)
  const cases=[]
  for(const [edge,gap,inset] of [['top',0,2],['top',0,20],['top',4,2],['top',10,2],['bottom',0,2],['bottom',0,20]]){
    assert.equal(await view(),'overview')
    await first.evaluate(el=>{document.activeElement.blur();el.scrollIntoView({block:'center'})})
    await frames()
    await first.evaluate((el,{edge,gap})=>{
      const r=el.getBoundingClientRect()
      scrollBy(0,edge==='top'?r.top-document.querySelector('nav').getBoundingClientRect().bottom-gap:r.bottom-innerHeight+gap)
    },{edge,gap})
    await frames()
    const pos=await first.evaluate((el,{edge,inset})=>{
      const r=el.getBoundingClientRect()
      const x=r.left+r.width/2,y=edge==='top'?r.top+inset:r.bottom-inset
      return {x,y,before:scrollY,hit:el.contains(document.elementFromPoint(x,y)),
        gap:edge==='top'?r.top-document.querySelector('nav').getBoundingClientRect().bottom:innerHeight-r.bottom}
    },{edge,inset})
    assert.ok(pos.hit&&Math.abs(pos.gap-gap)<1,JSON.stringify({width,edge,gap,pos}))
    await page.mouse.move(pos.x,pos.y)
    await page.mouse.down()
    await frames()
    const held=await first.evaluate((el,{x,y})=>({y:scrollY,hit:el.contains(document.elementFromPoint(x,y))}),pos)
    await page.mouse.up()
    await frames()
    const destination=await view()
    assert.ok(['people','overview'].includes(destination))
    cases.push({edge,gap,inset,delta:held.y-pos.before,hit:held.hit,opened:destination==='people'})
    if(destination==='people')await page.locator('nav [data-view="overview"]').click()
  }
  // Preserve the reason for the focus handler. Reverse Tab must uncover People.
  const next=page.locator('[data-stat-view="orgs"]')
  await next.focus()
  await first.evaluate(el=>scrollBy(0,el.getBoundingClientRect().top-document.querySelector('nav').getBoundingClientRect().bottom+12))
  await frames()
  const clearance=()=>first.evaluate(el=>el.getBoundingClientRect().top-document.querySelector('nav').getBoundingClientRect().bottom)
  assert.ok(await clearance()<-10)
  await page.keyboard.press('Shift+Tab')
  await frames()
  const visible=await clearance()
  assert.ok(await first.evaluate(el=>document.activeElement===el&&el.matches(':focus-visible')))
  assert.ok(visible>=6,JSON.stringify({width,visible}))
  await page.keyboard.press('Enter')
  await frames()
  assert.equal(await view(),'people')
  assert.equal(await page.evaluate(()=>window.calls),reads)
  assert.deepEqual(errors,[])
  await page.close()
  return {folder,width,linked,cases,visible,assets}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const results=[]
try{
  for(const folder of ['crm','board'])for(const width of [320,390,1366]){
    const pair=await Promise.all([false,true].map(linked=>run(browser,folder,width,linked)))
    for(const row of pair){results.push(row);console.log(JSON.stringify(row))}
  }
}finally{await browser.close()}
assert.equal(results.length,12)
const all=results.flatMap(r=>r.cases)
console.error(mode,all.filter(c=>c.opened).length+'/72 opened People,',
  all.filter(c=>c.delta!==0).length+' moved while held, 12/12 keyboard passes')
for(const {cases} of results){
  if(mode==='baseline'||mode==='round98'){
    const old=mode==='baseline'
    const opens=[false,true,false,true,old,true]
    assert.deepEqual(cases.map(c=>c.opened),opens)
    assert.deepEqual(cases.map(c=>c.hit),opens)
    assert.deepEqual(cases.map(c=>c.delta),[-8,-8,-4,0,old?0:8,old?0:8])
  }
  if(mode==='check')assert.ok(cases.every(c=>c.opened&&c.hit&&c.delta===0),'Count moved or missed a click')
}
