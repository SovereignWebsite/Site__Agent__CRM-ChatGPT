import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['dev','dev-fallback','focus','focus-fallback']
const args=process.argv.slice(2)
const prior=args[0]==='--prior'
if(prior) args.shift()
const delayed=args[0]==='--delay'
if(delayed) args.shift()
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,width,height,scale,mode){
  const url=pathToFileURL((prior?'round141/phone/':'round142/phone/')+copy+'.html').href
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:3,offline:true})
  const errors=[]
  page.setDefaultTimeout(6500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url) errors.push('unexpected request')})
  const session=await page.context().newCDPSession(page)
  const press=key=>page.keyboard.press(key)
  const rows=page.locator('main button[data-file-path]')
  const focused=el=>el.evaluate(b=>document.activeElement===b)
  try{
    await page.goto(url)
    await page.locator('#nav [data-view=files]').waitFor({state:'attached'})
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),copy.endsWith('fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:scale})
    const choice=page.locator('[data-mode='+mode+']')
    await choice.press('Enter')
    await page.waitForFunction(()=>document.activeElement?.dataset.filePath==='board/tasks/t-0042.json' && !document.querySelector('main pre'))
    await page.waitForTimeout(100)
    assert.equal(await rows.count(),65)
    await press('Enter')
    if(delayed) await page.waitForTimeout(30700)
    await press('Tab')
    assert.ok(await focused(rows.nth(33)))
    if(mode==='pair') await press('Space')
    await page.waitForFunction(()=>document.querySelector('#readings').textContent.length>0)
    assert.ok(await focused(rows.nth(33)))
    assert.equal(await page.locator('main [role=alert]').count(),mode==='pair'?2:1)
    assert.equal(await page.locator('main pre').count(),0)
    assert.equal(await page.locator('#file-filter').inputValue(),'  T-0042 ')
    const info=await page.evaluate(pair=>{
      const buttons=document.querySelectorAll('main button[data-file-path]')
      const target=pair?buttons[33].nextElementSibling:buttons[33]
      const vp=visualViewport
      return {below:vp.height+vp.offsetTop-target.getBoundingClientRect().bottom,scale:vp.scale,
        above:buttons[33].getBoundingClientRect().top-Math.max(vp.offsetTop,document.querySelector('#nav').getBoundingClientRect().bottom),
        links:[32,33].map(i=>buttons[i].getAttribute('aria-describedby'))}
    },mode==='pair')
    assert.ok(info.links[0] && info.links[0]!==info.links[1] && !!info.links[1]===(mode==='pair'))
    assert.ok(Math.abs(info.scale-scale)<0.001 && info.above>=0,JSON.stringify(info))
    const {nodes}=await session.send('Accessibility.getFullAXTree')
    const live=nodes.filter(n=>!n.ignored && n.role.value==='alert')
    assert.equal(live.length,mode==='pair'?2:1)
    const messages=new Set()
    for(let i=0;i<live.length;i++){
      const name=await rows.nth(32+i).innerText()
      const buttons=nodes.filter(n=>!n.ignored && n.role.value==='button' && n.name.value===name)
      assert.equal(buttons.length,1,name)
      const button=buttons[0]
      const expected=
        'File '+(33+i)+' of 65. Preview failed. Activate again to retry.'
      assert.equal(button.description.value,expected)
      messages.add(button.description.value)
      const related=button.properties.find(p=>p.name==='describedby').value.relatedNodes
      assert.equal(related.length,1)
      assert.equal(related[0].idref,info.links[i])
      const alert=live.find(n=>n.backendDOMNodeId===related[0].backendDOMNodeId)
      assert.ok(alert)
      assert.equal(alert.properties.find(p=>p.name==='live').value.value,'assertive')
      assert.equal(alert.properties.find(p=>p.name==='atomic').value.value,true)
      assert.equal(nodes.filter(n=>n.parentId===alert.nodeId && n.role.value==='StaticText').map(n=>n.name.value).join(''),expected)
    }
    assert.equal(messages.size,live.length)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll('main [role=alert]')].every(n=>n.scrollWidth<=n.clientWidth)))
    await press('Enter')
    await page.locator('#trial[open]').waitFor()
    const outcome=await page.locator('#trial-heading').innerText()
    const readings=await page.locator('#readings').innerText()
    assert.ok(readings.includes('After   '+info.below.toFixed(3)),readings)
    if(mode==='outside'){
      assert.ok(readings.includes('Offset  1.000'),readings)
      if(delayed && prior){
        assert.equal(outcome,'Review this run',readings)
        assert.match(readings,/Scroll moved +yes/)
        assert.ok(info.below>=8 && info.below<9)
      }else{
        assert.equal(outcome,'Scroll position held',readings)
        assert.match(readings,/Scroll moved +no/)
        assert.ok(info.below<0)
      }
      console.log('SCROLL',copy,delayed?'delayed':'immediate',readings.split('\n').slice(3,5).join(' '))
    }else if(outcome==='Space limited'){
      assert.ok(mode==='pair' && info.above<1 && info.below>=-1.5,readings)
    }else{
      assert.equal(outcome,'File stayed visible',readings)
      assert.ok(info.below>=8 && info.below<9)
    }
    await press('Tab')
    assert.ok(await focused(page.locator('#restore-trial')))
    await press('Enter')
    await page.locator('#comparison:not(:empty)').waitFor()
    assert.equal(await page.locator('#comparison').innerText(),'Restored task matches the original.')
    assert.equal(JSON.parse(await page.locator('main pre').textContent()).x_evidence.revision,'r3')
    assert.deepEqual(errors,[])
    console.log(prior && delayed?'REPRO':'PASS',copy,width,scale,mode,info.below.toFixed(3),outcome)
  }catch(e){
    console.error(copy,width,height,scale,mode,errors,await page.locator('#trial-heading').textContent(),await page.evaluate(()=>document.activeElement.tagName))
    throw e
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:variants){
    assert.ok(variants.includes(copy))
    for(const size of prior || delayed?[[390,844,1.25]]:[[1366,780,1],[390,844,1.1],[390,844,1.25],[375,812,1.33],[412,915,1.75],[320,568,2]])
      for(const mode of prior?['outside']:size[2]===1?['pair']:['edge','outside','pair']) await run(copy,...size,mode)
  }
}finally{await browser.close()}
