// Keep the pinned round 111 assets and local host. Add a no-key provider, never chat.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=readFileSync('run-visible.mjs','utf8')
const start=src.indexOf('  const summary=page.locator(')
const end=src.indexOf('  await page.close()',start)
assert.ok(start>0 && end>start)
const cases=String.raw`
  const delayed=process.argv[3]==='delayed'
  const fix=delayed || process.argv[3]==='revised'
  if(fix)await page.addScriptTag({content:readFileSync('question.js','utf8')})
  const summary=page.locator('details[data-path="'+path+'"] summary')
  await summary.press('Enter')
  const field=page.getByLabel('Proposed title')
  const title='Compare the two dates'
  await field.fill(title)
  await page.getByRole('button',{name:'Preview title'}).tap()
  const preview=page.locator('.title-trial [role=status]')
  const text=await preview.innerText()
  assert.ok(text.includes(title))
  assert.match(await page.locator('.title-trial strong').innerText(),/r2/)
  const reads=await page.evaluate(()=>window.reads)
  const ask=page.locator('#ask-toggle')
  const question=page.locator('#ask-q')
  const measure=async()=>page.evaluate(()=>{
    const q=document.querySelector('#ask-q'),drawer=document.querySelector('#ask')
    const r=q.getBoundingClientRect(),d=drawer.getBoundingClientRect(),s=getComputedStyle(q)
    const edge=parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset)
    const top=Math.max(d.top,visualViewport.offsetTop)
    const bottom=Math.min(d.bottom,visualViewport.offsetTop+visualViewport.height)
    return {top:r.top,bottom:r.bottom,edge,visible:r.top-edge>=top && r.bottom+edge<=bottom,
      focused:q===document.activeElement,scroll:drawer.scrollTop,value:q.value,caret:q.selectionStart}
  })
  await ask.tap()
  await page.waitForFunction(()=>document.activeElement.id==='ask-q')
  await question.fill('Check two dates')
  await question.evaluate(q=>q.setSelectionRange(6,6))
  await page.waitForTimeout(550)
  const portrait=await measure()
  const landscape={width:width===320?568:844,height:width}
  await page.setViewportSize(landscape)
  await page.waitForTimeout(550)
  const rotated=await measure()
  const valid=m=>{
    assert.equal(m.focused,true)
    assert.ok(m.edge>0 && m.visible,JSON.stringify(m))
    assert.equal(m.caret,6)
    assert.equal(m.value,'Check two dates')
  }
  if(fix){valid(portrait);valid(rotated)}
  else{
    assert.ok(rotated.focused && !rotated.visible,JSON.stringify(rotated))
    await question.evaluate(q=>q.scrollIntoView({block:'center'}))
    valid(await measure())
  }
  if(delayed){
    await page.evaluate(()=>window.releaseProvider())
    await page.waitForFunction(()=>document.getElementById('ask-status').textContent.includes('No model key'))
    await page.waitForTimeout(550)
    valid(await measure())
  }
  // Simulate additional lines arriving after layout, without changing the viewport.
  await page.evaluate(()=>{
    document.getElementById('ask').style.overflowAnchor='none'
    const status=document.querySelector('#ask-status')
    status.dataset.before=status.textContent
    status.textContent='Waiting for a local connection. '.repeat(26)
  })
  await page.waitForTimeout(550)
  const expanded=await measure()
  if(fix)valid(expanded)
  await page.evaluate(()=>{
    const status=document.querySelector('#ask-status')
    status.textContent=status.dataset.before
  })
  await page.waitForTimeout(550)
  const restored=await measure()
  if(fix)valid(restored)
  if(fix){
    await page.setViewportSize({width,height:landscape.width})
    await page.waitForTimeout(550)
    valid(await measure())
    // Once the reader moves to Close, a later resize must leave that choice alone.
    await page.locator('#ask .ask-head button').focus()
    await page.evaluate(()=>{document.querySelector('#ask').scrollTop=0})
    await page.setViewportSize(landscape)
    await page.waitForTimeout(550)
    assert.ok(await page.evaluate(()=>document.activeElement.matches('#ask .ask-head button') &&
      document.getElementById('ask').scrollTop===0))
  }
  await page.keyboard.press('Escape')
  await page.waitForFunction(()=>document.activeElement.id==='ask-toggle')
  assert.equal(await preview.innerText(),text)
  assert.equal(await field.inputValue(),title)
  assert.equal(await page.evaluate(()=>window.reads),reads)
  assert.equal(await page.evaluate(()=>window.chats),0)
`
const script=src.slice(0,start)+cases+src.slice(end)
writeFileSync('run-rotate.mjs',script
  .replace('hasTouch:true','hasTouch:true,isMobile:true')
  .replace('({app,records,js,css,surface})=>','({app,records,js,css,surface,hold})=>')
  .replace('},{app,records,js,css,surface})', '},{app,records,js,css,surface,hold:process.argv[3]==="delayed"})')
  .replace('window.sg={llm:{async chat(){','window.chats=0;window.sg={llm:{async available(){if(hold)await new Promise(resolve=>{window.releaseProvider=resolve});return {ok:false,reason:"ENOKEY"}},async chat(){window.chats++;')
  .replace('[320,390,1366]','[320,390]')
  .replace('surface,gaps}', 'surface,portrait,rotated,expanded,restored}'))
