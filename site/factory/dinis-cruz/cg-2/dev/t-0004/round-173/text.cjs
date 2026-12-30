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
    let failed=0,controls=0,passed=0,manual=0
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
      for(const file of ['fixed-size.html','index.html']){
        const prior=file==='fixed-size.html'
        for(const [width,height] of [[480,400],[683,320],[390,844],[1366,780]]){
          await page.setViewportSize({width,height})
          for(const root of ['crm','board']) for(const order of ['first','last']){
            await page.goto(origin+file)
            await page.selectOption('[name=root]',root)
            await page.selectOption('[name=history]',order)
            if(hasTouch) await button.tap()
            else {await button.focus();await page.keyboard.press('Enter')}
            await settle(page)
            const initial=await page.locator('section').getAttribute('aria-label')
            for(const percent of [125,150]){
              const m=await zoomText(page,percent)
              assert.equal(m.width,width)
              assert.equal(m.height,height)
              assert.ok(m.focus && m.overflow<=0)
              assert.equal(m.name,initial)
              for(const phrase of ['Review history','2 entries','Evidence changed too',
                root+'/tasks/t-0042.json','Confirm both dates','before retrying'])
                assert.ok(m.name.includes(phrase) && m.text.includes(phrase))
              if(!hasTouch && root==='crm' && order==='last')
                console.log(file,width,height,percent,Math.round(m.top),Math.round(m.bottom))
              if(prior){
                controls++
                if(m.top<0 || m.bottom>height) failed++
              }else{
                assert.ok(m.top>=6 && m.bottom<=height-6,JSON.stringify(m))
                passed++
              }
            }
            if(!prior && height<=400 && order==='last'){
              await zoomText(page,100)
              await page.evaluate(()=>{scrollTo(0,scrollY-32);window.moves=0})
              await settle(page)
              assert.equal((await zoomText(page,125)).moves,0)
              assert.equal((await zoomText(page,150)).moves,0)
              manual++
            }
            await page.keyboard.press('Shift+Tab')
            assert.ok(await button.evaluate(b=>document.activeElement===b))
            await page.selectOption('[name=root]',root==='crm'?'board':'crm')
            await page.evaluate(()=>window.moves=0)
            const cleared=await zoomText(page,100)
            assert.equal(cleared.name,null)
            assert.equal(cleared.moves,0)
            assert.ok(await page.locator('section').isHidden())
          }
        }
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    assert.ok(failed>0)
    console.log('PASS',browser.version(),failed,'clipped of',controls,'original,',passed,'revised,',manual,'manual')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
