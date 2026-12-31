const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const origin='https://practice.invalid/'
const files=['index.html',...['review-copy','fixture','example','result','plan','readback',
  'practice','operation','adapter','board','crm','review','title-preview'].map(name=>name+'.mjs')]
const allowed=new Map(files.map(name=>[origin+name,path.resolve(process.argv[2],'round-183',name)]))
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  let count=0
  try{
    for(const [width,height,hasTouch] of [[320,568,true],[568,320,false],[1366,780,false]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch})
      page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(5000)
      await page.route('**/*',route=>{
        const file=allowed.get(route.request().url())
        if(!file){errors.push('Unexpected request');return route.abort()}
        return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
      })
      await page.goto(origin+'index.html')
      const panel=page.locator('#result')
      async function activate(id){
        const button=page.locator('#'+id)
        if(hasTouch) await button.tap()
        else {await button.focus();await page.keyboard.press('Enter')}
      }
      async function expectPanel(state,stage){
        for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
          assert.ok(text.startsWith(state),text)
          assert.equal(text.includes('Recorded in this copy'),!!stage)
          if(stage) assert.ok(text.includes('Stage · '+stage))
          else assert.doesNotMatch(text,/Stage ·/)
        }
        assert.ok(await panel.evaluate(e=>e===document.activeElement && document.documentElement.scrollWidth<=innerWidth))
      }
      for(const root of ['crm','board']) for(const stage of ['Waiting','Done']){
        await page.selectOption('#root',root)
        await page.selectOption('#stage',stage.toLowerCase())
        for(const mode of ['clean','edit','missing','stale','later']){
          await page.selectOption('#change',mode)
          assert.ok(await panel.isHidden())
          assert.equal(await panel.getAttribute('aria-label'),null)
          await activate('prepare')
          await page.locator('#review').waitFor()
          assert.ok(await page.locator('#title').evaluate(e=>e===document.activeElement))
          const summary=await page.innerText('#summary')
          assert.ok(summary.includes('Working → '+stage) && summary.includes(root+'/tasks/t-0042.json'))
          await activate('save')
          assert.ok(await page.locator('#save').isHidden())
          if(['clean','later'].includes(mode)){
            await expectPanel('Pending verification')
            await activate('read')
            if(mode==='clean') await expectPanel('Recorded in this copy',stage)
            else {
              await expectPanel('Review changes')
              assert.ok((await panel.innerText()).includes('Evidence changed'))
            }
          }else{
            await expectPanel(mode==='edit'?'Draft changed':'Reload source')
            assert.ok((await panel.innerText()).includes('Nothing copied'))
          }
          assert.ok(await page.locator('#read').isHidden())
          count++
        }
      }
      await page.close()
    }
    assert.deepEqual(errors,[])
    assert.equal(count,60)
    console.log('PASS',count,'browser flows using synthetic files')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
