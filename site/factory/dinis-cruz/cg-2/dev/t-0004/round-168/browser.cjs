const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    let tests=0
    for(const width of [320,390,683,1366]) for(const touch of [false,true]) {
      const page=await browser.newPage({viewport:{width,height:720},hasTouch:touch})
      const files=['index.html','result.mjs','practice.mjs','../round-167/readback.mjs']
      const url='https://practice.invalid/round-168/index.html'
      await page.route('**/*',route=>{
        const name=files.find(f=>new URL(f,url).href===route.request().url())
        return name ? route.fulfill({path:path.resolve(__dirname,name),
          contentType:name.endsWith('.html')?'text/html':'text/javascript'}) : route.abort()
      })
      page.setDefaultTimeout(3000)
      await page.goto(url)
      const button=page.getByRole('button'), region=page.locator('section')
      const draft=page.locator('#draft')
      for(const root of ['crm','board']) for(const history of ['last','first','duplicate','single'])
        for(const change of [true,false]){
          await page.selectOption('[name=root]',root)
          await page.selectOption('[name=history]',history)
          await page.locator('[name=change]').setChecked(change)
          assert.equal(await region.isVisible(),false)
          if(touch) await button.tap()
          else {await button.focus();await page.keyboard.press('Enter')}
          const text=await region.innerText()
          const ambiguous=history!=='single'
          assert.equal(text.includes('Review history'),ambiguous)
          assert.equal(text.includes('2 entries'),ambiguous)
          assert.equal(text.includes('Evidence changed'),change)
          assert.equal(text.includes('Evidence changed too'),change && ambiguous)
          assert.equal(text.includes('Recorded in this copy'),!ambiguous && !change)
          for(const part of [root+'/tasks/t-0042.json','Design','Confirm both dates'])
            assert.ok(text.includes(part))
          assert.equal(await draft.innerText(),'Awaiting a reply')
          assert.ok(await draft.isVisible())
          assert.ok(await draft.evaluate(el=>el.getBoundingClientRect().top>=0))
          assert.ok(await region.evaluate(el=>el===document.activeElement &&
            el.getBoundingClientRect().bottom<=window.innerHeight+1))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
          await page.keyboard.press('Shift+Tab')
          assert.ok(await button.evaluate(el=>el===document.activeElement))
          tests++
        }
      await page.selectOption("[name=root]","crm")
      assert.equal(await region.textContent(),"")
      assert.equal(await region.getAttribute("aria-label"),null)
      assert.ok(await region.isHidden())
      await page.close()
    }
    console.log('PASS',tests,'Chromium',browser.version())
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
