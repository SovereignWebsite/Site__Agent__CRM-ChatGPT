const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page=await browser.newPage({offline:true})
    page.setDefaultTimeout(4000)
    const errors=[]
    page.on('pageerror',e=>{errors.push(e.message); console.error(e.message.slice(0,140))})
    page.on('request',r=>{if(!r.url().startsWith('file:')) errors.push(r.resourceType())})
    const key=k=>page.keyboard.press(k)
    const focus=()=>page.evaluate(()=>document.activeElement.id)
    const read=page.locator('#read'), result=page.locator('#result')
    await page.goto(pathToFileURL('CRM-Copy-Check.html').href)
    for(const width of [390,1366]) for(const root of ['crm','board']){
      await page.setViewportSize({width,height:844})
      for(const stage of ['waiting','done']) for(const change of ['neighbour','persistent','bothRevised']){
        for(const [id,value] of Object.entries({root,stage,change})) await page.selectOption('#'+id,value)
        await page.focus('#prepare')
        await key('Enter')
        await page.waitForSelector('#review:not([hidden])')
        await key('Tab')
        assert.equal(await focus(),'save')
        await key('Enter')
        async function check(){
          assert.equal(await focus(),'result')
          await key('Tab')
          assert.equal(await focus(),'read')
          await key('Enter')
          await page.waitForFunction(()=>document.activeElement.id==='result')
          return result.getAttribute('aria-label')
        }
        const warning=await check()
        assert.ok(warning.includes('Copy unverified') && warning.includes(root+'/tasks/t-0042.json') &&
          warning.includes(root+'/tasks/t-0043.json') && warning.includes('Other task differs'),warning)
        assert.doesNotMatch(warning,/Recorded in this copy|Task files read|Stage ·/)
        assert.equal(await read.textContent(),'Retry read only')
        assert.ok(await page.locator('#prepare').isDisabled())
        const next=await check()
        if(change==='persistent'){
          assert.equal(next,warning)
          assert.ok(await read.isVisible())
        }else if(change==='bothRevised'){
          assert.match(next,/Review changes/)
          assert.match(next,/Evidence changed/)
          assert.doesNotMatch(next,/Stage ·|Recorded in this copy/)
        }else{
          assert.match(next,/Recorded in this copy/)
          assert.ok(next.includes('Task files read · 2') && next.toLowerCase().includes('stage · '+stage),next)
          assert.ok(await read.isHidden())
        }
      }
    }
    assert.deepEqual(errors,[])
    console.log('PASS Chromium',browser.version(),'24 offline keyboard flows')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
