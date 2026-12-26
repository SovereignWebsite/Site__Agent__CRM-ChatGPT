// Run inside the patched dev copy after generating the four phone pages.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
let count=0
try {
  for(const root of ['crm','board']) for(const rev of ['r2','r3']){
    const url=pathToFileURL('phone/'+root+'-'+rev+'.html').href
    const path=root+'/tasks/t-0042.json'
    for(const [width,height] of [[320,568],[390,844],[760,390],[1366,780]]){
      const page=await browser.newPage({viewport:{width,height},offline:true})
      page.setDefaultTimeout(5000)
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(url)
      await page.locator('#task-status').waitFor()
      // Add names that sort before and after the target. No duplicate tasks.
      await page.evaluate(async ()=>{
        const {list,readText}=sg.vfs
        window.leading=40
        sg.vfs.list=async prefix=>{
          const files=await list(prefix)
          for(const folder of ['archive','work']){
            const n=folder==='archive'?window.leading:40
            for(let i=0;i<n;i++){
              const path=folder+'/'+i+'/t-0042.json'
              files.push({path,name:path,type:'file',size:2})
            }
          }
          return files
        }
        sg.vfs.readText=p=>/^(archive|work)\//.test(p)?Promise.resolve('{}'):readText(p)
        await start()
      })
      await page.locator('#nav [data-view="files"]').press('Enter')
      const filter=page.getByLabel('Filter files')
      const query='  T-0042.Json  '
      await filter.fill(query)
      const rows=page.locator('main button[data-file-path]')
      assert.equal(await rows.count(),81)
      assert.equal(await rows.nth(40).textContent(),path)
      await rows.nth(40).press('Enter')
      await page.evaluate(async ()=>{window.leading=13;await start()})
      await page.locator('main .crumbs button').press('Enter')
      assert.equal(await filter.inputValue(),query)
      assert.equal(await rows.count(),54)
      assert.equal(await rows.nth(13).textContent(),path)
      assert.ok(await rows.nth(13).evaluate(el=>{
        const r=el.getBoundingClientRect()
        return el===document.activeElement && r.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
          r.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
      }))
      assert.equal(page.url(),url)
      assert.equal(await page.evaluate(q=>JSON.stringify(window.__crmView).includes(q),query),false)
      await page.keyboard.press('Enter')
      assert.equal(JSON.parse(await page.locator('main pre').innerText()).x_evidence.revision,rev)
      assert.deepEqual(errors,[])
      count++
      await page.close()
    }
  }
  console.log(count,'returns to the exact path after reordering')
} finally {await browser.close()}
