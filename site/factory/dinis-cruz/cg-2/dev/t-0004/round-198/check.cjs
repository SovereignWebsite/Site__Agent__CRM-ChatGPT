const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    for (const touch of [false,true]) {
      const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:touch,isMobile:touch,offline:true})
      const errors = [], requests = []
      page.on('pageerror',e=>errors.push(e.message))
      page.on('request',r=>{ if (!r.url().startsWith('file:')) requests.push(r.resourceType()) })
      page.setDefaultTimeout(6000)
      await page.goto(pathToFileURL(process.env.PHONE_OUTPUT).href)
      await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent==='1 open task in the listed files.')
      assert.equal(await page.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
      assert.equal(await page.locator('.task-list details').getAttribute('data-path'),'board/tasks/t-0043.json')
      const key = k => page.keyboard.press(k)
      if (touch) await page.locator('#ask-toggle').tap()
      else { await key('Tab'); await key('Enter') }
      for (const [width,height] of [[390,844],[568,320],[320,240],[390,844]]) {
        await page.setViewportSize({width,height})
        await page.waitForTimeout(250)
        const result = await page.evaluate(()=>{
          const q=document.querySelector('#ask-q'), r=q.getBoundingClientRect(), css=getComputedStyle(q)
          const ring=parseFloat(css.outlineWidth)+parseFloat(css.outlineOffset)
          return {focus:document.activeElement.id,range:[q.selectionStart,q.selectionEnd],gap:q.scrollHeight-q.clientHeight-q.scrollTop,
            visible:r.top>=ring && r.bottom+ring<=innerHeight && r.left>=ring && r.right+ring<=innerWidth,
            sent:document.querySelectorAll('.ask-answers li').length}
        })
        assert.deepEqual(result,{focus:'ask-q',range:[856,857],gap:0,visible:true,sent:0},JSON.stringify({touch,width,result}))
      }
      await key('Enter')
      assert.equal(await page.locator('#ask-q').inputValue(),'Sample words for a long question. '.repeat(25)+'Example')
      assert.ok(await page.locator('#ask-go').isDisabled())
      assert.equal(await page.locator('.ask-answers li').count(),0)
      await key('Escape')
      assert.equal(await page.evaluate(()=>document.activeElement.id),'ask-toggle')
      assert.deepEqual(errors,[])
      assert.deepEqual(requests,[])
      await page.close()
      console.log('PASS offline',touch?'touch':'keyboard','four sizes, blocked submission, Escape')
    }
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
