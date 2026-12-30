const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const dir=path.resolve(process.argv[2],'round-168')
const origin='https://practice.invalid/round-168/'
const files=['earlier.html','index.html','practice.mjs','result.mjs','../round-167/readback.mjs']
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function measure(page,width,height) {
  await page.setViewportSize({width,height})
  await settle(page)
  return page.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    const region=document.querySelector('section')
    return {draft:box('#draft').top,label:box('aside b').top,top:box('section').top,
      bottom:box('section').bottom,overflow:document.documentElement.scrollWidth-innerWidth,
      focus:region===document.activeElement,name:region.getAttribute('aria-label'),
      text:region.innerText,moves:window.moves}
  })
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    let controls=0,checks=0,manual=0
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(5000)
      await page.route('**/*',r=>{
        const f=files.find(n=>new URL(n,origin).href===r.request().url())
        return f?r.fulfill({path:path.resolve(dir,f),
          contentType:f.endsWith('.html')?'text/html':'text/javascript'}):r.abort()
      })
      await page.addInitScript(()=>{
        const original=window.scrollBy.bind(window)
        window.moves=0
        window.scrollBy=options=>{window.moves++;original(options)}
      })
      const button=page.locator('button')
      for(const file of ['earlier.html','index.html']){
        const prior=file==='earlier.html'
        for(const percent of [100,125,150])
          for(const root of ['crm','board']) for(const order of ['first','last']){
            await page.setViewportSize({width:320,height:683})
            await page.goto(origin+file)
            await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',percent)
            await page.selectOption('[name=root]',root)
            await page.selectOption('[name=history]',order)
            if(hasTouch) await button.tap()
            else {await button.focus();await page.keyboard.press('Enter')}
            await settle(page)
            const sizes=[[480,400],[480,401]]
            if(!prior) sizes.push([568,512],[568,513],[568,512],[576,320],[577,320])
            const bottoms=[]
            for(const [w,h] of sizes){
              const m=await measure(page,w,h)
              bottoms.push(Math.round(m.bottom))
              assert.ok(m.focus && m.overflow<=0)
              for(const phrase of ['Review history','2 entries','Evidence changed too',
                root+'/tasks/t-0042.json','Confirm both dates','before retrying']){
                assert.ok(m.name.includes(phrase) && m.text.includes(phrase))
              }
              if(prior && h===401) assert.ok(m.bottom>401)
              else {
                assert.ok(m.top>=6 && m.bottom<=h-6,JSON.stringify({percent,w,h,m}))
                if(percent<=125 || w===480) assert.ok(m.draft>=0 && m.label>=0,JSON.stringify(m))
              }
            }
            if(root==='crm' && order==='last' && !hasTouch) console.log(file,percent,bottoms)
            if(prior) controls++
            else{
              checks++
              // A scroll before crossing the compact layout boundary must win.
              await measure(page,568,512)
              await page.evaluate(()=>{scrollTo(0,scrollY-14);window.moves=0})
              await settle(page)
              const after=await measure(page,568,513)
              assert.equal(after.moves,0,'unexpected scroll request during manual reading')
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
