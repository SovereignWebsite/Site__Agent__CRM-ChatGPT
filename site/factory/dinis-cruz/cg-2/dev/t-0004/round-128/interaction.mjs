import assert from 'node:assert/strict'

// Wait for a real toggle before the next distinct keyboard action. The
// same-turn regression below deliberately omits this wait between clicks.
export async function toggle(row,key){
  await row.evaluate(el=>{
    window.rowChanged=new Promise(resolve=>el.addEventListener('toggle',()=>resolve(el.open),{once:true}))
  })
  await row.locator('summary').press(key)
  return row.evaluate(()=>window.rowChanged)
}

export async function rapid(rows,reverse,control){
  const result=await rows.evaluateAll(async (pair,reverse)=>{
    if(pair.length!==2 || pair.some(el=>el.open)) throw Error('Expected two closed tasks')
    if(reverse) pair.reverse()
    const changed=el=>new Promise(resolve=>el.addEventListener('toggle',()=>resolve(),{once:true}))
    const done=Promise.all(pair.map(changed))
    for(const row of pair) row.querySelector('summary').click()
    await done
    const result=pair.filter(row=>row.open).map(row=>pair.indexOf(row))
    for(const row of pair) if(row.open){
      const closed=changed(row)
      row.open=false
      await closed
    }
    return result
  },reverse)
  assert.deepEqual(result,control?[0]:[1],reverse?'reverse order':'forward order')
}

export async function fileFocus(app,path,control){
  const heading=app.locator('main h2.mono')
  assert.equal(await heading.innerText(),path)
  if(control){
    assert.equal(await app.evaluate(()=>document.activeElement.tagName),'BODY')
    return
  }
  assert.ok(await heading.evaluate(el=>{
    const box=el.getBoundingClientRect()
    return document.activeElement===el && el.tabIndex===-1 &&
      box.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
      box.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
  }),'Task file heading must have visible focus')
  await heading.press('Shift+Tab')
  assert.ok(await app.locator('main .crumbs button').evaluate(el=>el===document.activeElement))
}

export async function longTask(row){
  const summary=row.locator('summary')
  for(const key of ['Enter','Space']){
    assert.equal(await toggle(row,key),true)
    await row.evaluate(el=>el.scrollIntoView({block:'end'}))
    assert.ok(await summary.evaluate(el=>el.getBoundingClientRect().top<0))
    assert.equal(await toggle(row,key),false)
    assert.ok(await summary.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return document.activeElement===el && box.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
        box.bottom<=innerHeight
    }),'Closing a long task lost visible focus')
  }
}
