const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const dir=path.resolve(process.argv[2],'round-168')
const origin='https://practice.invalid/round-168/'
const files=['before.html','index.html','practice.mjs','result.mjs','../round-167/readback.mjs']
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function measure(page,width) {
  await page.setViewportSize({width,height:320})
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
      for(const file of ['before.html','index.html']){
        const prior=file==='before.html'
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
            const heights=[]
            for(const width of [683,568,480,400]){
              const m=await measure(page,width)
              heights.push(Math.round(m.bottom))
              for(const phrase of ['Review history','2 entries','Evidence changed too',
                root+'/tasks/t-0042.json','Confirm both dates','before retrying']){
                assert.ok(m.name.includes(phrase) && m.text.includes(phrase))
              }
              assert.ok(m.focus)
              if(prior){
                if(width===400) assert.ok(m.bottom>320)
              }else{
                assert.ok(m.top>=6 && m.bottom<=314 && m.overflow<=0,JSON.stringify(m))
                if(percent<=125) assert.ok(m.draft>=0 && m.label>=0,JSON.stringify(m))
                assert.equal(await page.locator('#draft').innerText(),'Awaiting a reply')
              }
            }
            if(root==='crm' && order==='last' && !hasTouch) console.log(file,percent,heights)
            if(prior) controls++
            else {
              checks++
              await measure(page,683)
              await page.evaluate(()=>{scrollTo(0,scrollY-32);window.moves=0})
              await settle(page)
              for(const width of [568,480,400]) assert.equal((await measure(page,width)).moves,0)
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
