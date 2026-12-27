// Run beside round134/ and round135/. Only generated synthetic exercises are opened.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const args=process.argv.slice(2)
const prior=args[0]==='--prior'
if(prior) args.shift()
const copies=['dev','dev-fallback','focus','focus-fallback']
for(const name of args) assert.ok(copies.includes(name))
const sizes=[[320,568,360],[390,844,440],[760,390,320],[1366,780,480]]
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function check(copy,root,rev,width,height,short){
  const dir=(prior?'round134/':'round135/')+copy
  const url=pathToFileURL(dir+'/exercise/'+root+'-'+rev+'.html').href
  const touch=width<600
  const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch,isMobile:touch})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
  page.setDefaultTimeout(9000)
  const activate=el=>touch?el.tap():el.press('Enter')
  const path=root+'/tasks/t-0042.json'
  const file=page.getByRole('button',{name:path,exact:true})
  const rows=page.locator('main button[data-file-path]')
  const warning=page.locator('main [role=alert]')
  const toggle=page.locator('#exercise-toggle')
  const filter=page.getByLabel('Filter files')
  const json=page.locator('main pre')
  const focused=el=>el.evaluate(b=>b===document.activeElement)
  const bottom=el=>el.evaluate(b=>b.scrollIntoView({block:'end'}))
  const query='  T-0042 '
  try{
    await page.goto(url)
    await activate(page.locator('#nav [data-view="files"]'))
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),
      copy.endsWith('-fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    await filter.fill(query)
    assert.equal(await rows.count(),65)
    assert.equal(await rows.nth(32).textContent(),path)
    await activate(file)
    const record=JSON.parse(await json.innerText())
    assert.equal(record.x_evidence.revision,rev)
    await activate(toggle)
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    await activate(page.locator('main .crumbs button'))
    await activate(file)
    await bottom(file)
    await activate(file)
    const id=await warning.getAttribute('id')
    const description=await warning.innerText()
    assert.ok(id && description.includes('retry'))
    const lists=await page.evaluate(()=>window.__lists.length)
    await page.setViewportSize({width,height:short})
    await page.waitForTimeout(250)
    const y=await page.evaluate(()=>scrollY)
    await page.mouse.move(width/2,short-30)
    await page.mouse.wheel(0,125)
    await page.waitForFunction(y=>scrollY>y,y)
    await page.waitForTimeout(300)
    const moved=await page.evaluate(()=>scrollY)
    assert.equal(moved-y,125)
    await page.setViewportSize({width,height:short+48})
    await page.waitForTimeout(300)
    assert.equal(await page.evaluate(()=>scrollY),moved)
    assert.ok(await focused(file))
    await page.keyboard.press('Shift+Tab')
    const previous=rows.nth(31)
    assert.ok(await focused(previous))
    await bottom(previous)
    await page.keyboard.press('Tab')
    await page.waitForTimeout(200)
    const pos=await file.evaluate(b=>{
      const r=b.getBoundingClientRect()
      const a=document.getElementById(b.getAttribute('aria-describedby')).getBoundingClientRect()
      const nav=document.getElementById('nav').getBoundingClientRect()
      const {offsetTop,height}=visualViewport
      return {top:r.top-Math.max(nav.bottom,offsetTop),bottom:offsetTop+height-Math.max(r.bottom,a.bottom),
        keyboard:b===document.activeElement && b.matches(':focus-visible'),overflow:document.documentElement.scrollWidth-innerWidth}
    })
    assert.ok(pos.keyboard && pos.bottom>=0 && !pos.overflow,JSON.stringify(pos))
    assert.equal(pos.top<0,prior && width===320,JSON.stringify(pos))
    assert.equal(await file.getAttribute('aria-describedby'),id)
    assert.equal(await warning.getAttribute('id'),id)
    assert.equal(await warning.count(),1)
    assert.equal(await json.count(),0)
    assert.equal(await filter.inputValue(),query)
    assert.equal(await page.evaluate(()=>window.__lists.length),lists)
    const session=await page.context().newCDPSession(page)
    const {nodes}=await session.send('Accessibility.getFullAXTree')
    assert.ok(nodes.some(n=>n.role?.value==='button' && n.name?.value===path && n.description?.value===description))
    await session.detach()
    await page.keyboard.press('Enter')
    assert.equal(await warning.count(),0)
    assert.equal(await file.getAttribute('aria-describedby'),null)
    await activate(toggle)
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await activate(file)
    assert.deepEqual(JSON.parse(await json.innerText()),record)
    assert.deepEqual(errors,[])
    console.log('PASS',copy,root,rev,width,'top',pos.top,'bottom',pos.bottom)
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:copies) for(const root of ['crm','board'])
    for(const rev of ['r2','r3']) for(const size of sizes) await check(copy,root,rev,...size)
}finally{await browser.close()}
