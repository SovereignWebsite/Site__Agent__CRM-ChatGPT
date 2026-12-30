const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const dir=path.resolve(process.argv[2],'round-168')
const origin='https://practice.invalid/round-168/'
const files=['control.html','index.html','practice.mjs','result.mjs','../round-167/readback.mjs']
const settle=p=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function bounds(p){
  await settle(p)
  return p.evaluate(()=>{
    const box=s=>document.querySelector(s).getBoundingClientRect()
    const result=document.querySelector('section')
    return {draft:box('#draft').top,label:box('aside b').top,top:box('section').top,
      bottom:box('section').bottom,overflow:document.documentElement.scrollWidth-innerWidth,
      focus:result===document.activeElement,name:result.getAttribute('aria-label'),
      text:result.innerText}
  })
}
function verify(m,height,root){
  assert.ok(m.draft>=0 && m.label>=0 && m.top>=6 && m.bottom<=height-6 &&
    m.focus && m.overflow<=0,JSON.stringify(m))
  for(const phrase of ['Review history','2 entries','Evidence changed too',root+'/tasks/t-0042.json']){
    assert.ok(m.name.includes(phrase) && m.text.includes(phrase))
  }
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    let controls=0,checks=0
    for(const hasTouch of [false,true]){
      const page=await browser.newPage({hasTouch})
      page.setDefaultTimeout(3000)
      await page.route('**/*',r=>{
        const f=files.find(n=>new URL(n,origin).href===r.request().url())
        return f?r.fulfill({path:path.resolve(dir,f),
          contentType:f.endsWith('.html')?'text/html':'text/javascript'}):r.abort()
      })
      const button=page.locator('button')
      for(const file of ['control.html','index.html']){
        const control=file==='control.html'
        const sizes=control?[[683,320]]:[[480,320],[560,320],[568,320],[683,320],
          [640,360],[844,390],[683,400],[683,401]]
        for(const [width,height] of sizes) for(const root of ['crm','board'])
          for(const order of ['first','last']) for(const turn of [false,true]){
            await page.setViewportSize(turn?{width:height,height:width}:{width,height})
            await page.goto(origin+file)
            await page.selectOption('[name=root]',root)
            await page.selectOption('[name=history]',order)
            if(hasTouch) await button.tap()
            else {await button.focus();await page.keyboard.press('Enter')}
            await settle(page)
            if(turn) await page.setViewportSize({width,height})
            const m=await bounds(page)
            if(control){
              assert.ok(m.focus && (turn?m.bottom>height:m.draft<0),JSON.stringify(m))
              controls++
            }else{
              verify(m,height,root)
              assert.equal(await page.locator('#draft').innerText(),'Awaiting a reply')
              checks++
            }
            if(width===683 && height===320 && root==='crm' && order==='last' && !hasTouch)
              console.log(file,turn?'turned':'direct',m.draft,m.top,m.bottom)
            await page.keyboard.press('Shift+Tab')
            assert.ok(await button.evaluate(b=>document.activeElement===b))
          }
      }
      await page.close()
    }
    console.log('PASS',browser.version(),controls,'original failures,',checks,'revised checks')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
