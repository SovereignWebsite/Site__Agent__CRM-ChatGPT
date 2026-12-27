// Run from the parent of round132. Only generated offline files are used.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const sizes=[[320,568],[390,844],[760,390],[1366,780]]
const variants=['control','dev','dev-fallback']
if(existsSync('round131/focus')) variants.push('focus','focus-fallback')
const selection=process.argv.slice(2)
for(const name of selection) assert.ok(variants.includes(name))

async function check(copy,root,revision,width,height){
  const control=copy==='control'
  const touch=width<600
  const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch})
  const dir=control?'round131/dev':'round132/'+copy
  const url=pathToFileURL(dir+'/exercise/'+root+'-'+revision+'.html').href
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
  page.setDefaultTimeout(8000)
  const path=root+'/tasks/t-0042.json'
  const target=page.getByRole('button',{name:path,exact:true})
  const rows=page.locator('main button[data-file-path]')
  const warning=page.locator('main [role=alert]')
  const source=page.locator('main pre')
  const toggle=page.locator('#exercise-toggle')
  const filter=page.getByLabel('Filter files')
  const activate=el=>touch?el.tap():el.press('Enter')
  const bottom=()=>target.evaluate(el=>el.scrollIntoView({block:'end'}))
  const focus=el=>el.evaluate(e=>e===document.activeElement)
  async function position(){
    return target.evaluate(b=>{
      const alert=document.getElementById(b.getAttribute('aria-describedby'))
      const nav=document.querySelector('#nav').getBoundingClientRect().bottom
      const r=b.getBoundingClientRect()
      const {height,offsetTop}=visualViewport
      const bottom=height+offsetTop
      return {height,layout:innerHeight,focused:b===document.activeElement,
        clear:r.top>=Math.max(nav,offsetTop) && r.bottom<=bottom+1,
        below:alert?Math.ceil(alert.getBoundingClientRect().bottom-bottom):null,
        overflow:document.documentElement.scrollWidth-innerWidth}
    })
  }
  try{
    await page.goto(url)
    await page.locator('#task-status').waitFor()
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),
      copy.endsWith('-fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    await activate(page.locator('#nav [data-view="files"]'))
    const query='  T-0042 '
    await filter.fill(query)
    assert.equal(await rows.count(),65)
    assert.equal(await rows.nth(32).innerText(),path)
    await activate(target)
    const record=JSON.parse(await source.innerText())
    assert.equal(record.x_evidence.revision,revision)
    await activate(toggle)
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    assert.equal(await source.count(),0)
    await activate(page.locator('main .crumbs button'))
    assert.equal(await filter.inputValue(),query)
    assert.ok(await focus(target))
    await activate(target) // rejection at the normal return position
    assert.equal(await warning.count(),1)
    await bottom()
    assert.ok((await position()).below>0)
    await activate(target) // resolved negative reply at the bottom edge
    assert.equal(await warning.count(),1)
    assert.match(await warning.innerText(),/retry/)
    const pos=await position()
    assert.ok(pos.focused && pos.clear && !pos.overflow && pos.below!==null,JSON.stringify(pos))
    assert.ok(pos.below<=0,JSON.stringify(pos))
    const short={320:360,390:440,760:320,1366:480}[width]
    const baseline=await page.evaluate(()=>window.__lists.length)
    await page.setViewportSize({width,height:short})
    await page.waitForTimeout(250)
    const after=await position()
    assert.ok(after.focused && after.below!==null && after.layout===short,JSON.stringify(after))
    assert.equal(after.below>0,control,JSON.stringify(after))
    if(!control) assert.ok(after.clear && !after.overflow,JSON.stringify(after))
    await page.setViewportSize({width,height})
    await page.waitForTimeout(250)
    let zoom=null
    if(touch){
      // Chromium pinch zoom changes the visual viewport only. No keyboard emulation.
      await bottom()
      await warning.evaluate(el=>el.scrollIntoView({block:'end'}))
      const before=await position()
      assert.ok(before.focused && before.below<=1 && before.clear,JSON.stringify(before))
      const session=await page.context().newCDPSession(page)
      await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.25})
      await page.waitForTimeout(250)
      zoom=await position()
      assert.ok(zoom.layout===height && zoom.height<before.height && zoom.focused &&
        zoom.below!==null,JSON.stringify(zoom))
      assert.equal(zoom.below>0,control,JSON.stringify(zoom))
      if(!control) assert.ok(zoom.clear,JSON.stringify(zoom))
      await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
      await session.detach()
      await page.waitForTimeout(250)
    }
    if(!control){
      // Move away between the resize notification and the queued frame.
      const stable=await target.evaluate(async b=>{
        b.scrollIntoView({block:'end'})
        const y=scrollY
        window.dispatchEvent(new Event('resize'))
        const prev=document.querySelectorAll('main button[data-file-path]')[31]
        prev.focus({preventScroll:true})
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
        return document.activeElement===prev && scrollY===y
      })
      assert.ok(stable,'Resize stole focus or moved another file')
    }
    assert.equal(await page.evaluate(()=>window.__lists.length),baseline)
    assert.equal(await filter.inputValue(),query)
    assert.equal(await warning.count(),1)
    assert.equal(await source.count(),0)
    await activate(target)
    assert.equal(await warning.count(),0)
    assert.equal(await target.getAttribute('aria-describedby'),null)
    assert.match(await page.locator('#exercise-result').innerText(),/^Simulated preview succeeded/)

    if(!control && revision==='r3'){
      // Delay the response until the reader has moved to a different file.
      await page.evaluate(()=>{
        sg.ui.preview=()=>new Promise((resolve,reject)=>{
          window.failPreview=()=>reject(Error('synthetic'))
        })
      })
      await bottom()
      await activate(target)
      await page.keyboard.press('Shift+Tab')
      const previous=rows.nth(31)
      assert.ok(await focus(previous))
      const y=await page.evaluate(()=>scrollY)
      await page.evaluate(()=>window.failPreview())
      await warning.waitFor()
      assert.ok(await focus(previous))
      assert.equal(await page.evaluate(()=>scrollY),y)
      if(touch){
        // A smaller layout viewport exercises the geometry only.
        await page.setViewportSize({width,height:360})
        await bottom()
        await activate(target)
        await page.evaluate(()=>window.failPreview())
        await warning.waitFor()
        const small=await position()
        assert.ok(small.focused && small.clear && small.below!==null && small.below<=0,JSON.stringify(small))
        await page.setViewportSize({width,height})
      }
    }
    await activate(toggle)
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await activate(target)
    assert.deepEqual(JSON.parse(await source.innerText()),record)
    assert.deepEqual(errors,[])
    console.log('PASS',copy,root,revision,width,'layout',after.below,'visual',zoom?.below??'n/a')
  }finally{await page.close()}
}
try{
  for(const copy of selection.length?selection:variants){
    for(const root of ['crm','board']) for(const rev of ['r2','r3']){
      for(const [w,h] of sizes) await check(copy,root,rev,w,h)
    }
  }
}finally{await browser.close()}
