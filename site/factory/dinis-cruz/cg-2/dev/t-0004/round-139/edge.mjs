// Generated offline copies only. Hold responses independently of keyboard order.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['dev','dev-fallback','focus','focus-fallback']
const args=process.argv.slice(2)
const scaled=args[0]==='--scaled'
if(scaled) args.shift()
const prior=args[0]==='--prior'
if(prior) args.shift()
assert.ok(!(prior&&scaled))
for(const copy of args) assert.ok(variants.includes(copy))
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,root,revision,width,height,dpr=1,zoom=1){
  const url=pathToFileURL((prior?'round138/':'round139/')+copy+'/exercise/'+root+'-'+revision+'.html').href
  const mobile=width<600
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:mobile,isMobile:mobile,offline:true})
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
    const session=await page.context().newCDPSession(page)
    if(zoom!==1) await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:zoom})
    await frame()
    assert.equal(await page.evaluate(()=>devicePixelRatio),dpr)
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
        y:scrollY,pageTop:visualViewport.pageTop,scale:visualViewport.scale
      }
    },both)
    const results=[]
    for(const mode of ['edge','outside','pair']){
      await a.press('Enter')
      await page.keyboard.press('Tab')
      const both=mode==='pair'
      if(both) await page.keyboard.press('Enter')
      const own=await b.getAttribute('aria-describedby')
      assert.equal(!!own,both)
      await b.evaluate((el,mode)=>{
        if(mode==='pair') el=el.nextElementSibling
        el.scrollIntoView({block:'end'})
        if(mode==='outside') scrollBy(0,-1)
      },mode)
      await frame()
      const before=await measure(both)
      assert.ok(before.keyboard && before.above>=0,JSON.stringify(before))
      assert.ok(Math.abs(before.scale-zoom)<0.001,JSON.stringify(before))
      if(mode==='outside') assert.ok(before.below< -0.5,JSON.stringify(before))
      else assert.ok(Math.abs(before.below)<=(zoom===1?0.5:1.5),JSON.stringify(before))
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
        if(prior) assert.ok(after.below< -30,JSON.stringify(after))
        else if(both && zoom>1 && before.above+before.below<8){
          // A whole pixel more would put the focused file under the sticky menu.
          assert.ok(after.above<1 && after.below>=before.below,JSON.stringify({before,after}))
          assert.equal(after.below,before.below+Math.floor(before.above))
          console.log('LIMIT',copy,width,zoom,before.above,before.below,after.above,after.below)
        }else assert.ok(after.below>=8 && after.below<9,JSON.stringify({before,after}))
        results.push(before.below,after.below)
      }else{
        assert.equal(after.y,before.y,mode)
        assert.equal(after.pageTop,before.pageTop,mode)
        assert.ok(after.below<0)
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
    if(zoom!==1) await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
    await activate(toggle)
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await activate(a)
    assert.deepEqual(JSON.parse(await source.innerText()),record)
    assert.deepEqual(errors,[])
    console.log(prior?'REPRO':'PASS',copy,root,revision,width,dpr,zoom,...results)
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:variants) {
    if(scaled){
      for(const [width,height,dpr,zoom] of [[320,568,2,1],[390,844,3,1],[760,390,1.25,1],[1366,780,2,1],
          [320,568,2,1.25],[390,844,3,1.25],[320,568,2,1.5],[390,844,3,1.5],[320,568,2,2],[390,844,2,2]])
        await run(copy,'crm','r3',width,height,dpr,zoom)
      continue
    }
    for(const root of ['crm','board'])
      for(const revision of ['r2','r3']) for(const size of [[320,568],[390,844],[760,390],[1366,780]])
        await run(copy,root,revision,...size)
  }
}finally{await browser.close()}
