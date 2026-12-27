// Generated offline copies only. Hold responses independently of keyboard order.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['dev','dev-fallback','focus','focus-fallback']
const args=process.argv.slice(2)
const prior=args[0]==='--prior'
if(prior) args.shift()
for(const copy of args) assert.ok(variants.includes(copy))
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,root,revision,width,height){
  const url=pathToFileURL((prior?'round137/':'round138/')+copy+'/exercise/'+root+'-'+revision+'.html').href
  const mobile=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:true})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
  const rows=page.locator('main button[data-file-path]')
  const a=rows.nth(32), b=rows.nth(33)
  const filter=page.getByLabel('Filter files'), query='  T-0042 '
  const toggle=page.locator('#exercise-toggle')
  const source=page.locator('main pre')
  const activate=el=>mobile?el.tap():el.press('Enter')
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  try{
    await page.goto(url)
    await activate(page.locator('#nav [data-view="files"]'))
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),copy.endsWith('fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    await filter.fill(query)
    assert.equal(await rows.count(),65)
    const names=[await a.innerText(),await b.innerText()]
    assert.equal(names[0],root+'/tasks/t-0042.json')
    assert.notEqual(names[0],names[1])
    await activate(a)
    const record=JSON.parse(await source.innerText())
    assert.equal(record.x_evidence.revision,revision)
    await activate(toggle)
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    await activate(page.locator('main .crumbs button'))
    await a.waitFor()
    const lists=await page.evaluate(target=>{
      window.sg.ui.preview=path=>path!==target ? {ok:false} : new Promise(resolve=>{
        window.pendingPreview={path,resolve}
      })
      return window.__lists.length
    },names[0])
    const measure=both=>b.evaluate((el,both)=>{
      const rect=el.getBoundingClientRect()
      const {offsetTop,height}=visualViewport
      return {
        keyboard:el===document.activeElement && el.matches(':focus-visible'),
        above:rect.top-Math.max(offsetTop,document.querySelector('#nav').getBoundingClientRect().bottom),
        below:offsetTop+height-(both?el.nextElementSibling.getBoundingClientRect().bottom:rect.bottom),
        y:scrollY
      }
    },both)
    const results=[]
    for(const mode of ['edge','away','middle','pair']){
      await a.press('Enter')
      await page.keyboard.press('Tab')
      const both=mode==='pair'
      if(both) await page.keyboard.press('Enter')
      const own=await b.getAttribute('aria-describedby')
      assert.equal(!!own,both)
      await b.evaluate((el,mode)=>{
        if(mode==='pair') el=el.nextElementSibling
        el.scrollIntoView({block:mode==='middle'?'center':'end'})
        if(mode!=='middle') scrollBy(0,mode==='away'?-120:8)
      },mode)
      await frame()
      const before=await measure(both)
      assert.ok(before.keyboard && before.above>=0,JSON.stringify(before))
      if(mode==='edge'||both) assert.ok(Math.abs(before.below-8)<1)
      if(mode==='away') assert.ok(before.below< -100)
      if(mode==='middle') assert.ok(before.below>100)
      const request=await page.evaluate(()=>{
        const {path,resolve}=window.pendingPreview
        delete window.pendingPreview
        resolve({ok:false})
        return path
      })
      assert.equal(request,names[0])
      await page.waitForTimeout(250)
      const after=await measure(both)
      assert.ok(after.keyboard && after.above>=0,JSON.stringify(after))
      if(mode==='edge'||both){
        if(prior) assert.ok(after.below<0,JSON.stringify(after))
        else assert.ok(after.below>=8 && after.below<9,JSON.stringify(after))
        results.push(before.below,after.below)
      }else{
        assert.equal(after.y,before.y,mode)
        assert.equal(after.below<0,mode==='away')
      }
      const alert=page.locator('main [role=alert]')
      assert.equal(await alert.count(),both?2:1)
      const id=await alert.first().getAttribute('id')
      assert.ok(id)
      assert.equal(await a.getAttribute('aria-describedby'),id)
      assert.equal(await b.getAttribute('aria-describedby'),own)
      if(both) assert.equal(await alert.last().getAttribute('id'),own)
      assert.equal(await filter.inputValue(),query)
      assert.equal(await source.count(),0)
      assert.equal(await page.evaluate(()=>window.__lists.length),lists)
    }
    await activate(toggle)
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await activate(a)
    assert.deepEqual(JSON.parse(await source.innerText()),record)
    assert.deepEqual(errors,[])
    console.log(prior?'REPRO':'PASS',copy,root,revision,width,...results)
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:variants) for(const root of ['crm','board'])
    for(const revision of ['r2','r3']) for(const size of [[320,568],[390,844],[760,390],[1366,780]])
      await run(copy,root,revision,...size)
}finally{await browser.close()}
