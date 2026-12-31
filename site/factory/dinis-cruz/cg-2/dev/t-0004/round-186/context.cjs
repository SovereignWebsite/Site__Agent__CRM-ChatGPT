const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const files=['index.html','plan.mjs','example.mjs','verify-read.mjs','reader.mjs','result.mjs',
  'review-copy.mjs','review.mjs','title-preview.mjs','adapter.mjs','board.mjs','crm.mjs',
  'fixture.mjs','practice.mjs','readback.mjs','operation.mjs']
const origin='https://practice.invalid/'
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    for(const dir of ['round-185','round-186']){
      const revised=dir==='round-186'
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(7000)
      const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
      await page.route('**/*',route=>{
        const file=allowed.get(route.request().url())
        if(!file){errors.push('Unexpected request');return route.abort()}
        return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
      })
      await page.goto(origin+'index.html')
      const key=k=>page.keyboard.press(k)
      const panel=page.locator('#result'), read=page.locator('#read'), prepare=page.locator('#prepare')
      const reminder='Changing an option discards this copy.'
      const texts=async()=>[await panel.innerText(),await panel.getAttribute('aria-label')]
      let cases=0
      async function checkButton(){
        await key('Tab')
        const visible=await read.evaluate(async e=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const r=e.getBoundingClientRect(),s=getComputedStyle(e)
          const pad=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
          return e===document.activeElement && pad>0 &&
            Math.min(r.top,innerHeight-r.bottom,r.left,innerWidth-r.right)>=pad
        })
        assert.ok(visible,'Check or retry focus clipped')
        await key('Enter')
      }
      for(const [width,height] of [[320,568],[390,844],[568,320],[1366,780]]){
        await page.setViewportSize({width,height})
        for(const [root,stage] of [['board','done'],['crm','waiting']]){
          await page.selectOption('#root',root)
          await page.selectOption('#stage',stage)
          const task=root+'/tasks/t-0042.json'
          for(const mode of ['one','both','empty','revised']){
            await page.selectOption('#change',mode)
            await prepare.focus()
            await key('Enter')
            await page.locator('#review').waitFor()
            assert.ok((await page.innerText('#summary')).includes(task))
            await key('Tab')
            await key('Enter')
            for(const text of await texts()){
              assert.ok(text.startsWith('Pending verification') && text.includes(reminder))
              assert.equal(text.includes('Reviewed task · '+task),revised)
            }
            await checkButton()
            await page.getByText('Copy unverified',{exact:true}).waitFor()
            for(const text of await texts()){
              assert.ok(text.startsWith('Copy unverified') && text.includes('without saving again'))
              assert.equal(text.includes('Task total unavailable'),mode!=='empty')
              assert.equal(text.includes('0 tasks'),mode==='empty')
              assert.equal(text.includes('Reviewed task · '+task),revised)
              assert.equal(text.includes(reminder),revised)
              assert.doesNotMatch(text,/Recorded in this copy|Source ·|Stage ·|Task files read|t-0043/)
            }
            assert.ok(await panel.evaluate(e=>e===document.activeElement &&
              document.documentElement.scrollWidth<=innerWidth))
            assert.ok(await prepare.isDisabled())
            assert.equal(await read.innerText(),'Retry read only')
            await checkButton()
            const stale=mode==='revised'
            await page.getByText(stale?'Review changes':'Recorded in this copy',{exact:true}).waitFor()
            for(const text of await texts()){
              assert.ok(text.includes('Source · '+task) && text.includes('Task files read · 2'))
              assert.equal(text.includes('Evidence changed'),stale)
              assert.equal(text.includes('Stage · '),!stale)
              assert.ok(!text.includes(reminder) && !text.includes('Reviewed task ·'))
            }
            await key('Shift+Tab')
            assert.ok(await prepare.evaluate(e=>e===document.activeElement))
            cases++
          }
        }
      }
      assert.equal(cases,32)
      assert.deepEqual(errors,[])
      console.log('PASS',dir,cases,revised?'warnings retained context through retry':'missing context reproduced')
      await page.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
