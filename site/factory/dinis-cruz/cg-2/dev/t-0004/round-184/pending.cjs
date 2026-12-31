const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const origin='https://practice.invalid/'
const files=['index.html',...['review-copy','fixture','example','result','plan','readback',
  'practice','operation','adapter','board','crm','review','title-preview'].map(name=>name+'.mjs')]
const rootDir=path.resolve(process.argv[2])
const before=process.argv[3]==='before'
const dir=before?'round-183':'round-184'
const allowed=new Map(files.map(name=>[origin+name,path.join(rootDir,dir,name)]))

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  let cases=0
  try{
    const page=await browser.newPage()
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const file=allowed.get(route.request().url())
      if(!file){errors.push('Unexpected request');return route.abort()}
      return route.fulfill({path:file,contentType:file.endsWith('.html')?'text/html':'text/javascript'})
    })
    await page.goto(origin+'index.html')
    const key=k=>page.keyboard.press(k)
    const focus=async id=>assert.equal(await page.evaluate(()=>document.activeElement.id),id)
    const panel=page.locator('#result'),prepare=page.locator('#prepare'),read=page.locator('#read')
    async function receipt(state){
      for(const text of [await panel.innerText(),await panel.getAttribute('aria-label')]){
        assert.ok(text.startsWith(state),text)
        assert.equal(text.includes('Stage · '),state==='Recorded in this copy')
      }
      await focus('result')
    }
    for(const [width,height] of [[320,568],[568,320],[1366,780]]){
      await page.setViewportSize({width,height})
      for(const root of ['board','crm']) for(const stage of ['done','waiting']){
        await page.selectOption('#root',root)
        await page.selectOption('#stage',stage)
        for(const mode of ['clean','later']){
          await page.selectOption('#change',mode)
          await prepare.focus()
          await key('Enter')
          await page.locator('#review').waitFor()
          await focus('title')
          await key('Tab')
          await focus('save')
          await key('Enter')
          await receipt('Pending verification')
          assert.ok(await read.isVisible())
          const label=await panel.getAttribute('aria-label')
          await key('Shift+Tab')
          if(before){
            await focus('prepare')
            await key('Enter')
            await page.locator('#review').waitFor()
            assert.ok(await read.isHidden() && await panel.isHidden() && await page.isVisible('#save'))
          }else{
            await focus('change')
            await key('Enter')
            await key('Escape')
            assert.ok(await prepare.isDisabled() && await read.isVisible() && await page.isHidden('#save'))
            assert.equal(await panel.getAttribute('aria-label'),label)
            await key('Tab')
            await focus('read')
            await key('Enter')
            await receipt(mode==='clean'?'Recorded in this copy':'Review changes')
            assert.ok(await prepare.isEnabled() && await read.isHidden())
            await key('Shift+Tab')
            await focus('prepare')
            await key('Enter')
            await page.locator('#review').waitFor()
            assert.ok(await panel.isHidden())
            assert.equal(await panel.getAttribute('aria-label'),null)
          }
          cases++
        }
      }
    }
    assert.deepEqual(errors,[])
    assert.equal(cases,24)
    console.log('PASS',cases,before?'old resets reproduced':'pending copies checked and keyboard return verified')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
