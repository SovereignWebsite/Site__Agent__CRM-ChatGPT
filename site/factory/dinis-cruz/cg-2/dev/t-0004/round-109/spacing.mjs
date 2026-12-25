// Reuse the verified round 108 viewer, case runner and read-only synthetic host.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const harness=readFileSync('run-visible.mjs','utf8')
const start=harness.indexOf("  await field.fill('   ')")
const end=harness.indexOf('  await page.close()',start)
assert.ok(start>0 && end>start)
const cases=String.raw`
  const originalView=process.argv[3]==='original'
  const session=await page.context().newCDPSession(page)
  await session.send('Accessibility.enable')
  async function description(){
    const {root}=await session.send('DOM.getDocument')
    const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:'.title-trial input'})
    const {nodes}=await session.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false})
    assert.equal(nodes[0].role.value,'textbox')
    return nodes[0].description?.value||''
  }
  const currentTitle=JSON.parse(files[path]).title
  const doubled='Offer  two pilot dates'
  const prefix='Only spacing changed.'
  const propose=async (title,touch=false)=>{
    await field.fill(title)
    assert.equal(await result.textContent(),'')
    assert.equal(await description(),'')
    if(touch)await action.tap()
    else {
      await page.keyboard.press('Tab')
      assert.ok(await action.evaluate(el=>el===document.activeElement))
      await page.keyboard.press('Enter')
    }
    const raw=await result.textContent()
    const shown=await result.innerText()
    const ax=await description()
    assert.ok(raw.includes('Proposed title — '+title+'.'),raw)
    assert.equal(await field.inputValue(),title)
    assert.equal(await field.getAttribute('aria-invalid'),null)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    return {raw,shown,ax}
  }
  const first=await propose(doubled)
  if(originalView){
    for(const value of [first.shown,first.ax]){
      assert.ok(value.includes('Current title — '+currentTitle+'. Proposed title — '+currentTitle+'.'),value)
      assert.ok(!value.includes(prefix))
    }
  }else{
    const check=({raw,shown,ax},reason)=>{
      assert.equal(shown,raw)
      for(const value of [shown,ax])assert.ok(value.startsWith(prefix+' '+reason),value)
    }
    check(first,'After word 1, 1 space became 2 spaces.')
    check(await propose('Offer two   pilot dates',true),'After word 2, 1 space became 3 spaces.')
    check(await propose('Offer\u00a0two pilot dates',true),'After word 1, 1 space became 1 nonbreaking space.')
    check(await propose('Offer  two   pilot dates',true),'2 gaps changed.')
    for(const title of ['Offer  three pilot dates','offer two pilot dates']){
      const normal=await propose(title,true)
      assert.equal(normal.shown,normal.raw)
      assert.ok(!normal.shown.includes(prefix) && !normal.ax.includes(prefix))
      assert.ok(normal.ax.includes('Proposed title'))
    }
    assert.equal(await page.evaluate(()=>window.reads),reads)
    assert.equal(await page.evaluate(path=>RAWTEXT[path],path),files[path])
    await propose(doubled,true)
    await refresh(page)
    await returned()
    await reopen('r2')
    assert.equal(await description(),'')
    await field.fill(doubled)
    await page.evaluate(path=>{RAWTEXT[path]=RAWTEXT[path].replace('r2','r3')},path)
    await action.press('Enter')
    assert.equal(await field.count(),0)
    assert.match(await hint.innerText(),/Review unavailable. Refresh tasks/)
  }
  await session.detach()
`
writeFileSync('run-spacing.mjs',harness.slice(0,start)+cases+harness.slice(end).replace('surface,gaps}', 'surface,gaps,first}'))
