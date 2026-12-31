const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const base=path.resolve(process.argv[2])
const origin='https://practice.invalid/'
const copies=['old-step','round-168']
const files=['index.html','practice.mjs','result.mjs','operation.mjs','readback.mjs']
const allowed=new Map(copies.flatMap(dir=>files.map(file=>
  [origin+dir+'/'+file,path.join(base,dir,file)])))

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  let controls=0,warnings=0,others=0
  try{
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(9000)
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/*',route=>{
        const file=allowed.get(route.request().url())
        if(!file) return route.abort()
        return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
      })
      const panel=page.locator('section'),button=page.locator('button')
      for(const dir of copies){
        const prior=dir==='old-step'
        await page.goto(origin+dir+'/index.html')
        for(const [width,height] of [[320,568],[1366,780]]){
          await page.setViewportSize({width,height})
          for(const root of ['crm','board']) for(const changed of [false,true]){
            await page.selectOption('[name=root]',root)
            await page.locator('[name=change]').setChecked(changed)
            for(const mode of ['single','step-task','step-read','step-proposal','step-both']){
              await page.selectOption('[name=history]',mode)
              assert.ok(await panel.isHidden())
              assert.equal(await panel.textContent(),'')
              assert.equal(await panel.getAttribute('aria-label'),null)
              if(hasTouch) await button.tap()
              else {await button.focus();await page.keyboard.press('Enter')}
              await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
                requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
              const conflict=!prior && !['single','step-read'].includes(mode)
              const state=conflict?'Review next step':changed || mode==='step-read'?
                'Review changes':'Recorded in this copy'
              const wrong=prior && ['step-task','step-both'].includes(mode)
              for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
                assert.ok(text.startsWith(state),text)
                assert.equal(text.includes('Recorded in this copy'),state==='Recorded in this copy')
                assert.equal(text.includes('Wait for a reply'),wrong)
                assert.equal(text.includes('Confirm both dates'),!wrong && !conflict)
                assert.equal(text.includes('Proposed next step'),!conflict)
                assert.equal(text.includes('Evidence changed'),changed)
                assert.ok(text.includes(root+'/tasks/t-0042.json') && text.includes('Reviewed owner · Design'))
                if(conflict){
                  assert.ok(text.includes('reviewed wording') && text.includes('Keep the draft'))
                  assert.doesNotMatch(text,/undefined|for this operation/)
                }
              }
              assert.equal(await page.locator('#draft').innerText(),'Awaiting a reply')
              assert.ok(await panel.evaluate(el=>el===document.activeElement &&
                el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=innerHeight+1 &&
                document.documentElement.scrollWidth<=innerWidth))
              await page.keyboard.press('Shift+Tab')
              assert.ok(await button.evaluate(el=>el===document.activeElement))
              if(prior) controls++
              else if(conflict) warnings++
              else others++
            }
          }
        }
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    assert.deepEqual([controls,warnings,others],[80,48,32])
    console.log('PASS',controls,'controls,',warnings,'wording warnings,',others,'clean preparations')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
