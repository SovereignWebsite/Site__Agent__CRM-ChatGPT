// Run from the parent of round131. Only generated offline files are used.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const sizes=[[320,568],[390,844],[760,390],[1366,780]]
const variants=['control','dev','dev-fallback']
if(existsSync('round130/focus')) variants.push('focus','focus-fallback')
const selection=process.argv.slice(2)
for(const name of selection) assert.ok(variants.includes(name))

async function check(copy,root,revision,width,height){
  const control=copy==='control'
  const touch=width<600
  const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch})
  const url=pathToFileURL('round131/'+copy+'/exercise/'+root+'-'+revision+'.html').href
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
      return {focused:b===document.activeElement,clear:r.top>=nav && r.bottom<=innerHeight+1,
        below:alert?Math.ceil(alert.getBoundingClientRect().bottom-innerHeight):null,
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
    assert.equal(pos.below>0,control,JSON.stringify(pos))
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
    console.log('PASS',copy,root,revision,width,'bottom minus viewport',pos.below)
  }finally{await page.close()}
}
try{
  for(const copy of selection.length?selection:variants){
    for(const root of ['crm','board']) for(const rev of ['r2','r3']){
      for(const [w,h] of sizes) await check(copy,root,rev,w,h)
    }
  }
}finally{await browser.close()}
