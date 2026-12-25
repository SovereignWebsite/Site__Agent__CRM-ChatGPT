// Extend the round 109 synthetic browser matrix on the two disposable builds.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const harness=readFileSync('run-visible.mjs','utf8')
const start=harness.indexOf("  await field.fill('   ')")
const end=harness.indexOf('  await page.close()',start)
assert.ok(start>0 && end>start)
const cases=String.raw`
  const baseline=process.argv[3]==='baseline'
  const toggle=async open=>{
    await summary.evaluate(el=>{
      window.toggled=null
      el.parentElement.addEventListener('toggle',()=>{window.toggled=el.parentElement.open},{once:true})
    })
    await summary.press('Enter')
    await page.waitForFunction(expected=>window.toggled===expected,open)
  }
  const blocked=async()=>{
    assert.equal(await field.count(),0)
    assert.equal(await action.count(),0)
    assert.equal(await hint.count(),1)
    assert.match(await hint.innerText(),/Review unavailable. Refresh tasks/)
  }
  const preview=async()=>{
    await field.fill('Review both dates')
    await action.press('Enter')
    assert.match(await result.innerText(),/Proposed title — Review both dates/)
  }
  const change=async()=>page.evaluate(path=>{
    RAWTEXT[path]=RAWTEXT[path].replace('r2','r3')
    if(RAWTEXT[path]===window.data[path])throw Error('test must change only the cache')
  },path)
  const reset=async()=>page.evaluate(path=>{RAWTEXT[path]=window.data[path]},path)
  const navigate=async()=>{
    await page.locator('nav [data-view="people"]').press('Enter')
    await page.locator('nav [data-view="overview"]').press('Enter')
    await summary.waitFor()
  }
  await field.fill('Review both dates')
  await change()
  await action.tap()
  await blocked()
  assert.ok(await summary.evaluate(el=>el===document.activeElement))
  await toggle(false)
  await toggle(true)
  if(baseline){
    assert.equal(await page.locator('.title-trial strong').innerText(),'Evidence revision r3')
    assert.equal(await hint.count(),1)
    await preview()
  }else await blocked()
  await reset()
  await navigate()
  await toggle(true)
  if(baseline){
    assert.equal(await hint.count(),0)
    assert.equal(await page.locator('.title-trial strong').innerText(),'Evidence revision r2')
    await preview()
  }else await blocked()
  assert.equal(await page.evaluate(()=>window.reads),reads)
  if(!baseline){
    for(const failed of [[other],[path,other]]){
      await page.evaluate(list=>{window.fail=list},failed)
      await refresh(page)
      await inspect(page,A,0)
      assert.equal(await page.locator('.title-trial,.review-hint,.task-panel details').count(),0)
    }
    await page.evaluate(()=>{window.fail=[]})
    await refresh(page)
    await inspect(page,A)
    await reopen('r2')
    await preview()
    // No preview attempt before closing. A change while closed must also block.
    await toggle(false)
    await change()
    await navigate()
    await toggle(true)
    await blocked()
    await page.evaluate(path=>{window.data[path]=RAWTEXT[path]},path)
    await refresh(page)
    await inspect(page,A)
    await reopen('r3')
    await preview()
    // A normal reopen on the unchanged read is still allowed.
    await toggle(false)
    await reopen('r3')
    await preview()
  }
`
writeFileSync('run-retry.mjs',harness.slice(0,start)+cases+harness.slice(end)
  .replace('surface,gaps}', 'surface,baseline}'))
