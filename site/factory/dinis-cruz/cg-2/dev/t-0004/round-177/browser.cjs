const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const base=path.resolve(process.argv[2])
const origin='https://practice.invalid/'
const files=['index.html','practice.mjs','result.mjs','operation.mjs','readback.mjs']
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    const errors=[]
    let old=0,hidden=0,clean=0
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(6000)
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/*',r=>{
        const rel=r.request().url().slice(origin.length)
        if(!r.request().url().startsWith(origin) ||
           !['control','round-168'].some(dir=>files.some(f=>dir+'/'+f===rel))) return r.abort()
        return r.fulfill({path:path.join(base,rel),contentType:rel.endsWith('.html')?'text/html':'text/javascript'})
      })
      const button=page.locator('button'), panel=page.locator('section')
      for(const folder of ['control','round-168']){
        await page.goto(origin+folder+'/index.html')
        for(const [width,height] of [[320,568],[1366,780]]){
          await page.setViewportSize({width,height})
          for(const root of ['crm','board']) for(const changed of [false,true]){
            await page.selectOption('[name=root]',root)
            await page.locator('[name=change]').setChecked(changed)
            for(const order of ['last','mixed-last','mixed-first','first']){
              await page.selectOption('[name=history]',order)
              assert.ok(await panel.isHidden())
              assert.equal(await panel.getAttribute('aria-label'),null)
              assert.equal(await panel.textContent(),'')
              if(hasTouch) await button.tap()
              else {await button.focus();await page.keyboard.press('Enter')}
              await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>
                requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))))
              const text=await panel.innerText(), label=await panel.getAttribute('aria-label')
              for(const content of [text,label]){
                assert.ok(content.includes('Review history') && content.includes(root+'/tasks/t-0042.json'))
                assert.ok(content.includes('Design') && content.includes('Confirm both dates'))
                assert.equal(content.includes('Evidence changed too'),changed)
                assert.ok(!content.includes('Recorded in this copy'))
                if(folder==='round-168' && order.startsWith('mixed')){
                  assert.ok(content.includes('Check the draft operation ID'))
                  assert.doesNotMatch(content,/\b\d+ entr|undefined|History unavailable/)
                }else{
                  assert.ok(content.includes(folder==='control' && order==='mixed-last'
                    ?'1 entry for this operation':'2 entries for this operation'))
                  assert.ok(!content.includes('Check the draft operation ID'))
                }
              }
              assert.equal(await page.locator('#draft').innerText(),'Awaiting a reply')
              assert.ok(await panel.evaluate(el=>document.activeElement===el &&
                el.getBoundingClientRect().top>=0 && el.getBoundingClientRect().bottom<=innerHeight+1 &&
                document.documentElement.scrollWidth<=innerWidth))
              await page.keyboard.press('Shift+Tab')
              assert.ok(await button.evaluate(el=>document.activeElement===el))
              if(folder==='control') old++
              else if(order.startsWith('mixed')) hidden++
              else clean++
            }
          }
        }
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    assert.deepEqual([old,hidden,clean],[64,32,32])
    console.log('PASS',old,'controls,',hidden,'withheld counts,',clean,'clean counts')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
