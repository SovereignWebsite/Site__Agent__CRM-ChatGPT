// Offline touch smoke test on the generated long-list pages, no vault access.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const root of ['crm','board']) for(const [width,height] of [[320,568],[390,844]]){
    const url=pathToFileURL('round133/dev/exercise/'+root+'-r3.html').href
    const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true,isMobile:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
    page.setDefaultTimeout(8000)
    await page.goto(url)
    const target=page.getByRole('button',{name:root+'/tasks/t-0042.json',exact:true})
    const warning=page.locator('main [role=alert]')
    await page.locator('#nav [data-view="files"]').tap()
    await page.getByLabel('Filter files').fill('t-0042')
    await target.tap()
    await page.locator('#exercise-toggle').tap()
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    await page.locator('main .crumbs button').tap()
    await target.tap()
    await target.evaluate(b=>b.scrollIntoView({block:'end'}))
    await target.tap()
    const id=await warning.getAttribute('id')
    await page.setViewportSize({width:height,height:width})
    await page.waitForTimeout(250)
    const y=await page.evaluate(()=>scrollY)
    const session=await page.context().newCDPSession(page)
    const touch=(type,dy)=>session.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{x:Math.floor(height/2),y:width-30-dy}]
    })
    await touch('touchStart',0)
    for(let d=15;d<=120;d+=15){
      await touch('touchMove',d)
      await page.waitForTimeout(35)
    }
    await page.waitForTimeout(120)
    await touch('touchEnd',120)
    await page.waitForTimeout(500)
    const moved=await page.evaluate(()=>scrollY)
    assert.ok(moved-y>60,'Vertical swipe was lost')
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(()=>scrollY),moved)
    assert.equal(await warning.getAttribute('id'),id)
    assert.equal(await page.locator('main pre').count(),0)
    assert.deepEqual(errors,[])
    console.log('PASS',root,width,'scroll delta',moved-y)
    await page.close()
  }
} finally {await browser.close()}
