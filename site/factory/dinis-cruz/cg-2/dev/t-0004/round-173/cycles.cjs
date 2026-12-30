const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const dir=path.resolve(process.argv[2],'round-168')
const origin='https://practice.invalid/round-168/'
const files=['fixed-size.html','index.html','practice.mjs','result.mjs','../round-167/readback.mjs']
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))

async function zoomText(page,percent) {
  await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',percent)
  await settle(page)
  return page.evaluate(()=>{
    const panel=document.querySelector('section')
    const {top,bottom}=panel.getBoundingClientRect()
    return {top,bottom,focus:document.activeElement===panel,moves:window.moves,
      width:innerWidth,height:innerHeight,name:panel.getAttribute('aria-label'),
      text:panel.innerText,overflow:document.documentElement.scrollWidth-innerWidth}
  })
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    let passes=0
    const errors=[]
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(6000)
      page.on('pageerror',e=>errors.push(e.message))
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
      for(const [width,height] of [[480,400],[683,320],[390,844],[1366,780]]){
        await page.setViewportSize({width,height})
        await page.goto(origin+'index.html')
        if(hasTouch) await button.tap()
        else {await button.focus();await page.keyboard.press('Enter')}
        await settle(page)
        for(const percent of [125,150,100,125]){
          const m=await zoomText(page,percent)
          assert.ok(m.focus && m.top>=6 && m.bottom<=height-6,JSON.stringify({width,height,percent,m}))
          passes++
        }
        await page.keyboard.press('Shift+Tab')
        await page.evaluate(()=>window.moves=0)
        assert.equal((await zoomText(page,150)).moves,0)
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    console.log('PASS',passes,'cycle measurements, 8 other focus')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
