const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const origin='https://practice.invalid/'
const files=['index.html',...['verify-read','reader','review-copy','fixture','example','result',
  'plan','readback','practice','operation','adapter','board','crm','review','title-preview'].map(n=>n+'.mjs')]

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  try{
    for(const dir of ['round-189','round-190']){
      const old=dir==='round-189'
      const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
      let cases=0
      for(const input of old?['keyboard','touch']:['keyboard','touch','button']){
        const touch=input==='touch'
        const page=await browser.newPage({hasTouch:touch})
        page.setDefaultTimeout(7000)
        page.on('pageerror',e=>errors.push(e.message))
        await page.route('**/*',route=>{
          const file=allowed.get(route.request().url())
          if(!file){errors.push('Unexpected request');return route.abort()}
          return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
        })
        await page.goto(origin+'index.html')
        const key=k=>page.keyboard.press(k)
        const read=page.locator('#read'),panel=page.locator('#result')
        const measure=()=>page.evaluate(async()=>{
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
          const box=document.querySelector('#result').getBoundingClientRect()
          const button=document.querySelector('#read')
          const r=button.getBoundingClientRect(),s=getComputedStyle(button)
          const pad=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
          return {focus:document.activeElement.id,top:box.top,start:r.top,end:r.bottom,
            room:innerHeight-(r.bottom-box.top)-16,overflow:document.documentElement.scrollWidth-innerWidth,
            edge:Math.min(r.left,r.top,innerWidth-r.right,innerHeight-r.bottom)-pad}
        })
        async function next(id){
          if(touch) return page.tap('#'+id)
          await key('Tab')
          assert.equal(await page.evaluate(()=>document.activeElement.id),id)
          await key('Space')
        }
        for(const [width,height] of [[390,844],[320,568],[844,390],[568,320]]){
          if(old && width>height) continue
          for(const scale of old?[100]:[100,150]){
            await page.setViewportSize({width,height})
            await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',scale)
            await page.selectOption('#root','board')
            await page.selectOption('#stage','done')
            await page.selectOption('#change',scale===100?'noManifest':'layoutStale')
            if(touch) await page.tap('#prepare')
            else {await page.focus('#prepare');await key('Enter')}
            await page.locator('#review').waitFor()
            await next('save')
            await next('read')
            await page.getByText('Recheck manifest and tasks',{exact:true}).waitFor()
            if(input==='button') await key('Tab')
            const before=await measure()
            const label=await panel.getAttribute('aria-label')
            assert.ok(label.includes('Manifest missing') && label.includes('Stage · Done'))
            assert.equal(before.focus,input==='button'?'read':'result')
            await page.setViewportSize({width:height,height:width})
            // No action, focus change or automatic scroll before measuring.
            const a=await measure()
            const detail=JSON.stringify({dir,width,input,scale,...a})
            if(scale===100 && input==='keyboard') console.log(detail)
            assert.equal(a.focus,before.focus,detail)
            assert.equal(a.overflow,0,detail)
            assert.equal(await panel.getAttribute('aria-label'),label)
            cases++
            if(old){assert.ok(a.start>=width,detail);continue}
            if(input==='button') assert.ok(a.edge>=0,detail)
            else{
              assert.ok(a.top>=7 && a.top<width-44,detail)
              if(a.room>=0) assert.ok(a.end<=width-7,detail)
            }
            if(touch){
              if(a.room>=0) await page.touchscreen.tap(height/2,(a.start+a.end)/2)
              else await read.tap()
            }else{
              if(input!=='button') await key('Tab')
              const b=await measure()
              assert.ok(b.focus==='read' && b.edge>=0,JSON.stringify(b))
              await key('Space')
            }
            await read.waitFor({state:'hidden'})
            for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
              if(scale===150){
                assert.match(text,/Evidence changed/)
                assert.doesNotMatch(text,/New task folder|Stage ·/)
              }else assert.ok(text.includes('New task folder · board/tasks/') && text.includes('Stage · Done'))
            }
          }
        }
        if(!old && input==='keyboard'){
          // Keep the user's scroll position on height-only changes, and
          // don't pull someone back to a receipt after focus moves away.
          await page.setViewportSize({width:390,height:844})
          await page.evaluate(()=>document.documentElement.style.fontSize='100%')
          await page.selectOption('#change','both')
          await page.focus('#prepare')
          await key('Enter')
          await page.locator('#review').waitFor()
          await next('save')
          await next('read')
          await page.getByText('Retry read only',{exact:true}).waitFor()
          assert.equal((await measure()).focus,'result')
          await page.evaluate(()=>scrollTo(0,0))
          await page.setViewportSize({width:390,height:500})
          assert.equal((await measure()).focus,'result')
          assert.equal(await page.evaluate(()=>scrollY),0)
          await page.focus('#root')
          await page.setViewportSize({width:844,height:390})
          assert.equal((await measure()).focus,'root')
          assert.equal(await page.evaluate(()=>scrollY),0)
          assert.ok(await page.isDisabled('#prepare') && await read.isVisible())
          console.log('PASS height-only change and unrelated focus left scroll position alone')
        }
        await page.close()
      }
      assert.deepEqual(errors,[])
      assert.equal(cases,old?4:24)
      console.log('PASS',dir,cases,old?'offscreen controls':'turns and rechecks')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
