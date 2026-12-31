const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const origin='https://practice.invalid/'
const files=['index.html',...['verify-read','reader','review-copy','fixture','example','result',
  'plan','readback','practice','operation','adapter','board','crm','review','title-preview'].map(n=>n+'.mjs')]

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  let controls=0,checks=0
  try{
    for(const [width,height,touch] of [[320,568,false],[390,844,true],[568,320,false],[1366,780,false]]){
      for(const dir of ['round-187','round-188']){
        const old=dir==='round-187'
        const page=await browser.newPage({viewport:{width,height},hasTouch:touch})
        page.on('pageerror',e=>errors.push(e.message))
        page.setDefaultTimeout(7000)
        const allowed=new Map(files.map(f=>[origin+f,path.resolve(process.argv[2],dir,f)]))
        let mode
        await page.route('**/*',route=>{
          const file=allowed.get(route.request().url())
          if(!file){errors.push('Unexpected request');return route.abort()}
          if(file.endsWith('.mjs')) return route.fulfill({path:file,contentType:'text/javascript'})
          let body=fs.readFileSync(file,'utf8')
          if(old){
            // Change only the simulated read on the earlier No change page.
            const original=body
            body=mode==='noManifest'?
              body.replace('Object.keys(files)','Object.keys(files).filter(p=>p!=="manifest.json")'):
              body.replace('async readText(name){','async readText(name){ if(name==="manifest.json") return "{}"')
            assert.notEqual(body,original)
          }
          return route.fulfill({body,contentType:'text/html'})
        })
        const panel=page.locator('#result'),read=page.locator('#read')
        const texts=async()=>[await panel.innerText(),await panel.getAttribute('aria-label')]
        const key=k=>page.keyboard.press(k)
        async function next(id){
          const button=page.locator('#'+id)
          if(touch) return button.tap()
          await key('Tab')
          assert.ok(await button.evaluate(async e=>{
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
            const r=e.getBoundingClientRect(),s=getComputedStyle(e)
            const pad=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
            return e===document.activeElement && pad>0 &&
              Math.min(r.top,innerHeight-r.bottom,r.left,innerWidth-r.right)>=pad
          }),id+' focus at '+width)
          await key('Space')
        }
        for(const root of old?['board']:['board','crm']){
          for(mode of old?['noManifest','changedLayout']:['noManifest','changedLayout','layoutStale']){
            await page.goto(origin+'index.html')
            await page.selectOption('#root',root)
            await page.selectOption('#stage','done')
            if(!old) await page.selectOption('#change',mode)
            await page.focus('#prepare')
            await key('Enter')
            await page.locator('#review').waitFor()
            await next('save')
            await next('read')
            await page.getByText('Recorded in this copy',{exact:true}).waitFor()
            for(const text of await texts()){
              assert.ok(text.includes('Stage · Done') && text.includes('Task files read · 2'))
              assert.ok(text.includes('Source · '+root+'/tasks/t-0042.json'))
              assert.ok(!text.includes('New task folder'))
              if(old) assert.doesNotMatch(text,/manifest|layout/i)
              else{
                assert.ok(text.includes(mode==='changedLayout'?'Task layout changed':'Manifest missing'))
                assert.ok(text.includes('Recheck the manifest before creating a task.'))
                assert.ok(text.includes('Changing an option discards this copy.'))
              }
            }
            if(old){assert.ok(await read.isHidden());controls++;continue}
            assert.ok(await panel.evaluate(e=>e===document.activeElement && document.documentElement.scrollWidth<=innerWidth))
            assert.equal(await read.innerText(),'Recheck manifest and tasks')
            assert.ok(await page.isDisabled('#prepare') && await page.isHidden('#save'))
            await next('read')
            await read.waitFor({state:'hidden'})
            assert.ok(await page.isEnabled('#prepare'))
            for(const text of await texts()){
              assert.doesNotMatch(text,/Manifest missing|Task layout changed|discards this copy/)
              if(mode==='layoutStale'){
                assert.match(text,/Review changes/)
                assert.match(text,/Evidence changed/)
                assert.doesNotMatch(text,/Stage ·|New task folder|Recorded in this copy/)
              }else{
                assert.ok(text.includes('New task folder · '+root+'/tasks/'))
                assert.ok(text.includes('Stage · Done'))
              }
            }
            checks++
          }
        }
        await page.close()
      }
    }
    assert.deepEqual(errors,[])
    assert.deepEqual([controls,checks],[8,24])
    console.log('PASS',controls,'previous receipts without warning,',checks,'layout warnings and rechecks')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
