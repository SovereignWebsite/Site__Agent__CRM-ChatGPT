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
    for(const dir of ['round-184','round-185']){
      const old=dir==='round-184'
      const page=await browser.newPage()
      page.setDefaultTimeout(5000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
      await page.route('**/*',route=>{
        const file=allowed.get(route.request().url())
        if(!file){errors.push('Unexpected request');return route.abort()}
        return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
      })
      const button=page.locator('#prepare')
      const style=()=>button.evaluate(e=>{
        const s=getComputedStyle(e)
        return [s.backgroundColor,s.color,s.borderStyle,s.cursor]
      })
      const key=k=>page.keyboard.press(k)
      let checked=0,clipped=0
      async function measure(width,mode){
        const rect=await page.locator('#read').evaluate(async e=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const s=getComputedStyle(e),r=e.getBoundingClientRect()
          const pad=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
          return {focused:e===document.activeElement,pad,bottom:r.bottom,
            room:Math.min(r.top,innerHeight-r.bottom,r.left,innerWidth-r.right)}
        })
        assert.ok(rect.focused && rect.pad>0)
        if(rect.room<rect.pad) clipped++
        if(!old) assert.ok(rect.room>=rect.pad,JSON.stringify({width,mode,rect}))
        if(width===320 && mode==='clean') console.log(dir,'320 bottom',rect.bottom,'room',rect.room)
        checked++
      }
      for(const [width,height] of [[320,568],[390,844],[568,320],[1366,780]]){
        await page.setViewportSize({width,height})
        for(const mode of old?['clean','later']:['clean','later','both','revised']){
          await page.goto(origin+'index.html')
          await page.selectOption('#root','board')
          await page.selectOption('#stage','done')
          await page.selectOption('#change',mode)
          await button.focus()
          const enabled=await style()
          await key('Enter')
          await page.locator('#review').waitFor()
          await key('Tab')
          await key('Enter')
          assert.ok(await button.isDisabled())
          const disabled=await style()
          if(old) assert.deepEqual(disabled,enabled)
          else {
            assert.notEqual(disabled[0],enabled[0])
            assert.deepEqual(disabled.slice(2),['dashed','not-allowed'])
          }
          for(const k of ['Shift+Tab','Enter','Escape','Tab']) await key(k)
          await measure(width,mode)
          await key('Enter')
          if(['both','revised'].includes(mode)){
            assert.ok(await button.isDisabled())
            await key('Tab')
            await measure(width,mode)
            await key('Enter')
          }
          assert.ok(await button.isEnabled())
          assert.deepEqual(await style(),enabled)
          await key('Shift+Tab')
          assert.ok(await button.evaluate(e=>e===document.activeElement))
        }
      }
      assert.deepEqual(errors,[])
      console.log(dir,checked,'focus checks,',clipped,'clipped')
      await page.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
