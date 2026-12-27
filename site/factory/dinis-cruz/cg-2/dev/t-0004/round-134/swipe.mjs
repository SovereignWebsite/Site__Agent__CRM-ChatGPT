// Offline touch smoke test on the generated long-list pages, no vault access.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const prior=args[0]==='--prior'
if(prior) args.shift()
const copies=['dev','dev-fallback','focus','focus-fallback']
for(const name of args) assert.ok(copies.includes(name))
try{
  for(const copy of args.length?args:copies) for(const revision of ['r2','r3'])
  for(const root of ['crm','board']) for(const [width,height] of [[320,568],[390,844]]){
    const dir=(prior?'round133/':'round134/')+copy
    const url=pathToFileURL(dir+'/exercise/'+root+'-'+revision+'.html').href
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
    const source=page.locator('main pre')
    const record=JSON.parse(await source.innerText())
    assert.equal(record.x_evidence.revision,revision)
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),
      copy.endsWith('-fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    const toggle=page.locator('#exercise-toggle')
    await toggle.tap()
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    await page.locator('main .crumbs button').tap()
    await target.tap()
    await target.evaluate(b=>b.scrollIntoView({block:'end'}))
    await target.tap()
    const id=await warning.getAttribute('id')
    await page.setViewportSize({width:height,height:width})
    await page.waitForTimeout(250)
    const y=await page.evaluate(()=>scrollY)
    const reads=await page.evaluate(()=>window.__lists.length)
    const focus=()=>target.evaluate(b=>b===document.activeElement)
    assert.ok(await focus())
    assert.ok(id)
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
    assert.ok(await focus())
    await page.setViewportSize({width:height,height:width+40})
    await page.waitForTimeout(300)
    const expanded=await page.evaluate(()=>scrollY)
    assert.equal(expanded,prior?y:moved,JSON.stringify({prior,y,moved,expanded}))
    if(!prior){
      // Repeated events, another increase and a return to the initial height.
      await page.evaluate(()=>{
        window.dispatchEvent(new Event('resize'))
        visualViewport.dispatchEvent(new Event('resize'))
      })
      for(const change of [40,60,0]){
        await page.setViewportSize({width:height,height:width+change})
        await page.waitForTimeout(250)
        assert.equal(await page.evaluate(()=>scrollY),moved)
      }
    }
    assert.ok(await focus())
    assert.equal(await target.getAttribute('aria-describedby'),id)
    assert.equal(await warning.getAttribute('id'),id)
    assert.equal(await source.count(),0)
    assert.equal(await page.getByLabel('Filter files').inputValue(),'t-0042')
    assert.equal(await page.evaluate(()=>window.__lists.length),reads)
    await target.tap()
    assert.equal(await warning.count(),0)
    await toggle.tap()
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await target.tap()
    assert.deepEqual(JSON.parse(await source.innerText()),record)
    assert.deepEqual(errors,[])
    console.log('PASS',copy,revision,root,width,'swipe',moved-y,'resize',expanded-moved)
    await page.close()
  }
} finally {await browser.close()}
