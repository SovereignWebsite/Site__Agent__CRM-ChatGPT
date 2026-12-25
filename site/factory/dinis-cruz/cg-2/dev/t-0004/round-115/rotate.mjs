import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const sentence='Compare dates for the next planning meeting and confirm the two possible options with everyone before the review this Friday afternoon.'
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
async function run(root,width,height,scale) {
  const page=await browser.newPage({viewport:{width,height},hasTouch:true})
  page.setDefaultTimeout(3000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL(root==='crm'?'practice.html':'board.html').href
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.goto(url)
  if(scale===150) await page.addStyleTag({
    content:'#nav button,#nav a{font-size:21px}#nav .n{font-size:18px}.title-trial{font-size:22.5px}'
  })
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
    await measure(page)
    await key('Tab')
    await focused(preview)
    await measure(page)
    await key('Enter')
    await download.waitFor()
    await key('Tab')
    await focused(download)
    const portrait=await measure(page)
    const original=await page.locator('#title-review-result').innerText()
    assert.ok(original.includes(title))
    if(!baseline) assert.equal(await download.getAttribute('aria-describedby'),'title-review-result')
    const save=async()=>{
      const [file]=await Promise.all([page.waitForEvent('download'),key('Enter')])
      return readFileSync(await file.path(),'utf8')
    }
    const bytes=await save()
    assert.equal(JSON.parse(JSON.parse(bytes).text).title,title)
    const turn=async(w,h,control)=>{
      await page.setViewportSize({width:w,height:h})
      await page.waitForTimeout(400)
      await focused(control)
      const m=await measure(page)
      if(!baseline) {
        assert.ok(m.visible,JSON.stringify({root,width,scale,m}))
        if(control===download && m.fits) assert.ok(m.together)
      }
      return m
    }
    const landscape=await turn(height,width,download)
    const returned=await turn(width,height,download)
    assert.equal(await page.locator('#title-review-result').innerText(),original)
    assert.equal(await save(),bytes)
    await key('Shift+Tab')
    await focused(preview)
    const actionTurn=await turn(height,width,preview)
    await key('Shift+Tab')
    await focused(field)
    await field.evaluate(el=>el.setSelectionRange(6,11))
    const fieldTurn=await turn(width,height,field)
    assert.deepEqual(await field.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd]),[title,6,11])
    // Leave the review open but move focus away. No jump back on rotation.
    const refresh=page.locator('.task-head button')
    await refresh.focus()
    await page.evaluate(()=>scrollTo(0,0))
    await page.setViewportSize({width:height,height:width})
    await page.waitForTimeout(400)
    await focused(refresh)
    assert.equal(await page.evaluate(()=>scrollY),0)
    await key('Enter')
    await download.waitFor({state:'detached'})
    const stops=[landscape,returned,actionTurn,fieldTurn].map(m=>m.visible)
    console.log(JSON.stringify({root,width,scale,portrait,landscape,returned,stops}))
  }
  await propose(sentence)
  assert.deepEqual(errors,[])
  await page.close()
}
try {
  for(const root of ['crm','board']) for(const [w,h] of [[320,568],[390,844]])
    for(const scale of [100,150]) await run(root,w,h,scale)
} finally {await browser.close()}
