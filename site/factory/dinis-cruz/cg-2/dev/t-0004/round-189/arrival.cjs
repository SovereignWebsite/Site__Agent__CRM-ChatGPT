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
    for(const dir of ["round-188","round-189"]){
      const old=dir==='round-188'
      let cases=0,fit=0
      const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
      for(const touch of [false,true]){
        const page=await browser.newPage({hasTouch:touch})
        page.on('pageerror',e=>errors.push(e.message))
        page.setDefaultTimeout(7000)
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
            height:r.height,room:innerHeight-(r.bottom-box.top)-16,
            edge:Math.min(r.left,r.top,innerWidth-r.right,innerHeight-r.bottom)-pad,
            overflow:document.documentElement.scrollWidth-innerWidth}
        })
        async function activate(id){
          if(touch) return page.tap('#'+id)
          await key('Tab')
          assert.equal(await page.evaluate(()=>document.activeElement.id),id)
          await key('Space')
        }
        for(const [width,height] of [[320,568],[568,320],[390,844],[1366,780]]){
          if(old && width>320 && height>320) continue
          await page.setViewportSize({width,height})
          for(const scale of old?[100]:[100,150]){
            await page.evaluate(n=>document.documentElement.style.fontSize=n+'%',scale)
            for(const mode of old?['noManifest']:['noManifest','changedLayout','layoutStale']){
              await page.selectOption('#root','board')
              await page.selectOption('#stage','done')
              await page.selectOption('#change',mode)
              if(touch) await page.tap('#prepare')
              else {await page.focus('#prepare');await key('Enter')}
              await page.locator('#review').waitFor()
              await activate('save')
              await activate('read')
              await page.getByText('Recheck manifest and tasks',{exact:true}).waitFor()
              // Measure before anything scrolls the action into view.
              const a=await measure()
              if(mode==='noManifest') console.log(dir,width,touch?'tap':'key',scale,JSON.stringify(a))
              assert.equal(a.focus,'result')
              assert.ok(a.height>=44 && a.overflow<=0)
              for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
                assert.ok(text.includes('Stage · Done') && text.includes('board/tasks/t-0042.json'))
                assert.ok(text.includes(mode==='changedLayout'?'Task layout changed':'Manifest missing'))
                assert.ok(!text.includes('New task folder'))
              }
              cases++
              if(old){assert.ok(a.start>=height);continue}
              if(scale===100) assert.ok(a.room>=0,JSON.stringify(a))
              if(a.room>=0){
                assert.ok(a.top>=7 && a.end<=height-7,JSON.stringify(a))
                fit++
              }else assert.ok(a.top>=0 && a.top<height,JSON.stringify(a))
              if(touch){
                if(a.room>=0) await page.touchscreen.tap(width/2,(a.start+a.end)/2)
                else await read.tap()
              }else{
                await key('Tab')
                const b=await measure()
                assert.ok(b.focus==='read' && b.edge>=0,JSON.stringify(b))
                await key('Space')
              }
              await read.waitFor({state:'hidden'})
              for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
                if(mode==='layoutStale'){
                  assert.match(text,/Review changes/)
                  assert.doesNotMatch(text,/New task folder|Stage ·/)
                }else assert.ok(text.includes('New task folder · board/tasks/') && text.includes('Stage · Done'))
              }
            }
          }
        }
        await page.close()
      }
      assert.deepEqual(errors,[])
      assert.equal(cases,old?4:48)
      console.log('PASS',dir,cases,old?'offscreen on arrival':fit+' fit, '+(cases-fit)+' required scrolling')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
