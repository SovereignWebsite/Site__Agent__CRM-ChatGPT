const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const dir=path.resolve(process.argv[2],'round-168')
const origin='https://practice.invalid/round-168/'
const files=['prior.html','index.html','practice.mjs','result.mjs','../round-167/readback.mjs']
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function measure(page,height) {
  await page.setViewportSize({width:683,height})
  await settle(page)
  return page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    const result=document.querySelector('section')
    return {draft:box('#draft').top,label:box('aside b').top,top:box('section').top,
      bottom:box('section').bottom,overflow:document.documentElement.scrollWidth-innerWidth,
      focus:result===document.activeElement,name:result.getAttribute('aria-label'),
      text:result.innerText,scroll:scrollY}
  })
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    let controls=0,checks=0,manual=0
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(3000)
      await page.route('**/*',r=>{
        const f=files.find(n=>new URL(n,origin).href===r.request().url())
        return f?r.fulfill({path:path.resolve(dir,f),
          contentType:f.endsWith('.html')?'text/html':'text/javascript'}):r.abort()
      })
      const button=page.locator('button')
      for(const file of ['prior.html','index.html']){
        const prior=file==='prior.html'
        for(const percent of (prior?[100,125]:[100,125,150]))
          for(const root of ['crm','board']) for(const order of ['first','last']){
            await page.setViewportSize({width:320,height:683})
            await page.goto(origin+file)
            await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',percent)
            await page.selectOption('[name=root]',root)
            await page.selectOption('[name=history]',order)
            if(hasTouch) await button.tap()
            else {await button.focus();await page.keyboard.press('Enter')}
            await settle(page)
            const initial=await measure(page,390)
            assert.ok(initial.focus && initial.bottom<=390)
            const end=await measure(page,320)
            if(root==='crm' && order==='last' && !hasTouch)
              console.log(file,percent,initial.bottom,end.bottom,end.draft)
            for(const phrase of ['Review history','2 entries','Evidence changed too',
              root+'/tasks/t-0042.json','Confirm both dates']){
              assert.ok(end.name.includes(phrase) && end.text.includes(phrase))
            }
            assert.ok(end.focus)
            if(prior){
              assert.ok(end.bottom>320)
              controls++
            }else{
              assert.ok(end.top>=6 && end.bottom<=314 && end.overflow<=0,JSON.stringify(end))
              if(percent<=125) assert.ok(end.draft>=0 && end.label>=0)
              assert.equal(await page.locator('#draft').innerText(),'Awaiting a reply')
              checks++
              // Repeat a contraction with a small deliberate scroll between stages.
              await measure(page,390)
              await page.evaluate(()=>scrollBy(0,-14))
              await settle(page)
              const before=await page.evaluate(()=>scrollY)
              const after=await measure(page,320)
              assert.equal(after.scroll,before,'keep manual reading position')
              manual++
            }
            await page.keyboard.press('Shift+Tab')
            assert.ok(await button.evaluate(b=>document.activeElement===b))
            await page.selectOption('[name=root]',root==='crm'?'board':'crm')
            assert.ok(await page.locator('section').isHidden())
            assert.equal(await page.locator('section').getAttribute('aria-label'),null)
          }
      }
      await page.close()
    }
    console.log('PASS',browser.version(),controls,'prior failures,',checks,'revised,',manual,'manual')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
