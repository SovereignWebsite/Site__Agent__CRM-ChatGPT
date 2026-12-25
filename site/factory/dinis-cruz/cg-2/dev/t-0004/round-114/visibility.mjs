import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const sentence='Compare dates for the next planning meeting and confirm the two possible options with everyone before the review this Friday afternoon.'
const sizes=[[320,568],[390,844],[760,900],[1366,900]]
const baseline=process.argv[2]==='before'
async function measure(page) {
  return page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const nav=document.querySelector('#nav').getBoundingClientRect().bottom
    const result=document.querySelector('#title-review-result').getBoundingClientRect()
    const el=document.activeElement, b=el.getBoundingClientRect(), s=getComputedStyle(el)
    const border=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
    return {nav,comparison:result.top,top:b.top,bottom:b.bottom,edge:border,
      visible:b.top-border>=nav && b.bottom+border<=innerHeight,
      fits:b.bottom-result.top<=innerHeight-nav-16,
      together:result.top>=nav && b.bottom+border<=innerHeight,
      overflow:document.documentElement.scrollWidth>innerWidth}
  })
}
async function run(root,width,height) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(3000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL(root==='crm'?'practice.html':'board.html').href
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.goto(url)
  const summary=page.locator('details[data-path="'+root+'/tasks/t-0042.json"] summary')
  const field=page.getByLabel('Proposed title')
  const preview=page.getByRole('button',{name:'Preview title'})
  const download=page.getByRole('button',{name:'Download draft JSON'})
  const key=k=>page.keyboard.press(k)
  const focused=async el=>assert.ok(await el.evaluate(e=>e===document.activeElement))
  await summary.press('Enter')
  await field.waitFor()
  await key('Tab')
  await focused(field)
  async function propose(title) {
    await field.fill(title)
    const input=await measure(page)
    await key('Tab')
    await focused(preview)
    const action=await measure(page)
    await key('Enter')
    await download.waitFor()
    await key('Tab')
    await focused(download)
    const box=await measure(page)

    if (!baseline) {
      assert.ok(box.visible && !box.overflow)
      if(title===sentence) assert.ok(box.fits)
      if(box.fits) assert.ok(box.together)
      if(title===sentence && width===320) assert.ok(box.comparison>=box.nav+7)
    }
    await key('Shift+Tab')
    await focused(preview)
    const back=await measure(page)
    await key('Shift+Tab')
    await focused(field)
    const edit=await measure(page)
    const controls=[input,action,box,back,edit].map(m=>m.visible)
    console.log(JSON.stringify({root,width,kind:title===sentence?'design':'oversize',...box,controls}))
    if (!baseline) assert.ok(controls.every(Boolean))
    assert.equal(await field.inputValue(),title)
  }
  await propose(sentence)
  await propose('W'.repeat(240))
  if (!baseline) {
    await page.reload()
    await summary.tap()
    await field.tap()
    await field.fill(sentence)
    await preview.tap()
    const [file]=await Promise.all([page.waitForEvent('download'),download.tap()])
    const draft=JSON.parse(readFileSync(await file.path(),'utf8'))
    assert.equal(draft.path,root+'/tasks/t-0042.json')
    assert.equal(JSON.parse(draft.text).title,sentence)
    assert.equal(JSON.parse(draft.baseText).x_evidence.revision,'r2')
  }
  assert.deepEqual(errors,[])
  await page.close()
}
try {
  for(const root of ['crm','board']) for(const [w,h] of sizes) await run(root,w,h)
} finally {await browser.close()}
