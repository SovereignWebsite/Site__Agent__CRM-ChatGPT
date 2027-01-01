const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const origin='https://practice.invalid/'
const files=['index.html',...['verify-read','reader','review-copy','fixture','example','result',
  'plan','readback','practice','operation','adapter','board','crm','review','title-preview'].map(n=>n+'.mjs')]

// Measure the outline before a locator or a second key can scroll the page.
async function measure(page){
  return page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const button=document.getElementById('read')
    const rect=button.getBoundingClientRect(),style=getComputedStyle(button)
    const ring=parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset)
    return {focus:document.activeElement.id,visible:button.matches(':focus-visible'),
      width:innerWidth,height:innerHeight,ring,bottom:rect.bottom,
      gap:innerHeight-rect.bottom-ring,top:rect.top-ring,
      side:Math.min(rect.left,innerWidth-rect.right)-ring}
  })
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  try{
    console.log('Chromium',browser.version())
    for(const dir of ['round-190','round-191']){
      const old=dir==='round-190'
      const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
      let cases=0,clipped=0
      for(const isMobile of [true,false]) for(const hasTouch of [true,false]){
        const page=await browser.newPage({isMobile,hasTouch,viewport:{width:568,height:320}})
        page.setDefaultTimeout(7000)
        page.on('pageerror',e=>errors.push(e.message))
        await page.route('**/*',route=>{
          const file=allowed.get(route.request().url())
          if(!file){errors.push('Unexpected request');return route.abort()}
          return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
        })
        const key=k=>page.keyboard.press(k)
        const panel=page.locator('#result')
        // Repeat the reported case from a fresh page, then vary direction and evidence.
        const tests=[[568,320,150,'noManifest'],[568,320,150,'noManifest']]
        if(!old) tests.push([320,568,150,'noManifest'],[568,320,150,'layoutStale'],
          [390,844,100,'changedLayout'],[844,390,100,'noManifest'])
        for(const [width,height,scale,mode] of tests){
          await page.setViewportSize({width,height})
          await page.goto(origin+'index.html')
          await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',scale)
          await page.selectOption('#root','board')
          await page.selectOption('#stage','done')
          await page.selectOption('#change',mode)
          if(hasTouch){
            for(const id of ['prepare','save','read']) await page.tap('#'+id)
          }else{
            await page.focus('#prepare')
            for(const k of ['Enter','Tab','Enter','Tab','Enter']) await key(k)
          }
          await page.getByText('Recheck manifest and tasks',{exact:true}).waitFor()
          await key('Tab')
          const before=await measure(page)
          assert.equal(before.focus,'read')
          const label=await panel.getAttribute('aria-label')
          assert.ok(label.includes('Stage · Done') && label.includes('board/tasks/t-0042.json'))
          await page.setViewportSize({width:height,height:width})
          const after=await measure(page)
          const detail=JSON.stringify({dir,isMobile,hasTouch,scale,mode,...after})
          if(width===568 && mode==='noManifest') console.log(detail)
          assert.equal(after.focus,'read',detail)
          assert.ok(after.visible && after.ring>0 && after.top>=0 && after.side>=0,detail)
          assert.equal(after.height,width,detail)
          assert.equal(after.width,height,detail)
          assert.equal(await panel.getAttribute('aria-label'),label)
          if(after.gap<0) clipped++
          // Allow other browser versions to have already fixed the earlier behaviour.
          if(!old) assert.ok(after.gap>=0,detail)
          await key('Space')
          await page.locator('#read').waitFor({state:'hidden'})
          for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
            if(mode==='layoutStale'){
              assert.match(text,/Evidence changed/)
              assert.doesNotMatch(text,/Stage ·|New task folder/)
            }else{
              assert.ok(text.includes('Stage · Done') && text.includes('New task folder · board/tasks/'))
            }
          }
          cases++
        }
        await page.close()
      }
      assert.deepEqual(errors,[])
      assert.equal(cases,old?8:24)
      console.log(old?'CONTROL':'PASS',dir,cases,'turns and rechecks,',clipped,'clipped outlines')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
