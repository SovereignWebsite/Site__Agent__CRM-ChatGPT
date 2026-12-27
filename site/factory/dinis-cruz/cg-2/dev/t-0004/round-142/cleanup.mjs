// Hold host replies in memory. Inspect real listener counts without wrapping the viewer.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['dev','dev-fallback','focus','focus-fallback']
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy){
  assert.ok(variants.includes(copy))
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:true})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const session=await page.context().newCDPSession(page)
  const rows=page.locator('main button[data-file-path]')
  const alerts=page.locator('main [role=alert]')
  const filter=page.locator('#file-filter')
  const tick=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const settle=(i,reply)=>page.evaluate(([i,reply])=>{
    if(reply==='reject') window.calls[i].reject(Error('synthetic hidden detail'))
    else window.calls[i].resolve({ok:reply})
  },[i,reply])
  try{
    await page.goto(pathToFileURL('round142/'+copy+'/exercise/board-r3.html').href)
    await page.locator('#nav [data-view=files]').press('Enter')
    await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.25})
    await page.evaluate(()=>{
      window.calls=[]
      window.sg.ui.preview=path=>new Promise((resolve,reject)=>window.calls.push({path,resolve,reject}))
    })
    const targets=[]
    for(const [expression,type] of [['window','scroll'],['visualViewport','scroll'],['document','focusin']]){
      const {result}=await session.send('Runtime.evaluate',{expression})
      const count=async()=>{
        const {listeners}=await session.send('DOMDebugger.getEventListeners',{objectId:result.objectId,depth:0})
        return listeners.filter(l=>l.type===type).length
      }
      targets.push({count,start:await count()})
    }
    async function observers(){
      await tick()
      assert.deepEqual(await Promise.all(targets.map(async t=>await t.count()-t.start)),[0,0,0])
    }
    async function filtered(query,size){
      await filter.fill(query)
      await tick()
      assert.equal(await rows.count(),size)
      assert.equal(await alerts.count(),0)
    }
    await filtered('  WoRK/ ',32)
    const path=await rows.nth(3).getAttribute('data-file-path')
    assert.match(path,/^work\/\d+\/t-0042\.json$/)
    const row=page.locator('main button[data-file-path="'+path+'"]')
    async function start(n){
      await row.press('Enter')
      assert.equal(await alerts.count(),0)
      assert.deepEqual(await page.evaluate(()=>window.calls.map(c=>c.path)),Array(n).fill(path))
      await observers()
    }
    async function warning(position,size){
      await observers()
      assert.equal(await alerts.count(),1)
      assert.equal(await alerts.textContent(),'File '+position+' of '+size+'. Preview failed. Activate again to retry.')
      assert.equal(await alerts.getAttribute('id'),await row.getAttribute('aria-describedby'))
      assert.ok(!(await page.locator('body').innerText()).includes('synthetic hidden detail'))
    }
    await start(1)
    await start(2)
    await settle(0,'reject')
    await observers()
    assert.equal(await alerts.count(),0)
    await settle(1,'reject')
    await warning(4,32)
    await start(3)
    await filtered(path,1)
    await observers()
    await settle(2,false)
    await observers()
    assert.equal(await alerts.count(),0)
    await start(4)
    await settle(3,false)
    await warning(1,1)
    await filtered('t-0042',65)
    const index=await rows.evaluateAll((list,path)=>list.findIndex(el=>el.dataset.filePath===path),path)
    assert.equal(index,36)
    await start(5)
    console.log('HOLD',copy,'waiting beyond the former observation limit')
    await page.waitForTimeout(30500)
    await observers()
    assert.equal(await alerts.count(),0)
    await settle(4,'reject')
    await warning(37,65)
    await start(6)
    await settle(5,true)
    await observers()
    assert.equal(await alerts.count(),0)
    assert.equal(await row.getAttribute('aria-describedby'),null)
    // A whole list can be pending at once. Replace every row, then release
    // all old requests in reverse order while the same file is visible again.
    await filtered('work/',32)
    await rows.evaluateAll(list=>list.forEach(button=>button.click()))
    assert.equal(await page.evaluate(()=>new Set(window.calls.slice(6).map(c=>c.path)).size),32)
    await observers()
    await filtered(path,1)
    await observers()
    await page.evaluate(()=>window.calls.slice(6).reverse().forEach(c=>c.resolve(false)))
    await observers()
    assert.equal(await alerts.count(),0)
    assert.equal(await row.getAttribute('aria-describedby'),null)
    assert.deepEqual(errors,[])
    console.log('PASS',copy,'4/32, 1/1, 37/65, retry, removal, 30-second hold, late reply, recovery and 32 concurrent requests')
  }finally{await page.close()}
}
try{
  for(const copy of process.argv.length>2?process.argv.slice(2):variants) await run(copy)
}finally{await browser.close()}
