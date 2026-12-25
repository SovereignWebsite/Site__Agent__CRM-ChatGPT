// Reuse the synthetic host, checked assets and case runner from round 106.
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
const original = readFileSync('check.mjs','utf8')
const start = original.indexOf('  let page=await open({vaultId:A})')
const end = original.indexOf('  assert.deepEqual(errors,[])',start)
assert.ok(start>0 && end>start)
const harness = original.slice(0,start)
  .replace('const root=process.argv[2]', "const root='trial'")
  .replace('60d0af65baaafdf4','eae043fdcee9e0b4')
  .replace('d32ab869f7d44c3c','f34a4570cab1878b')
  .replace('dd40c58342c134d5','9d1ca9300ffdbc5b')
  .replace('newPage({viewport:', 'newPage({hasTouch:true,viewport:')
assert.ok(harness.includes("const root='trial'"))
const body = String.raw`
  const page=await open({vaultId:A})
  await inspect(page,A)
  const summary=page.locator('details[data-path="'+path+'"] summary')
  const hint=summary.locator('.review-hint')
  const field=page.getByLabel('Proposed title')
  const action=page.getByRole('button',{name:'Preview title'})
  const result=page.locator('.title-trial [role=status]')
  const tap=()=>page.locator('.task-head button').tap()
  const reopen=async revision=>{
    await summary.press('Enter')
    await field.waitFor()
    assert.equal(await hint.count(),0)
    assert.equal(await field.inputValue(),'')
    assert.equal(await page.locator('.title-trial strong').innerText(),'Evidence revision '+revision)
    assert.equal(await result.innerText(),'')
    await page.keyboard.press('Tab')
    assert.ok(await field.evaluate(el=>el===document.activeElement))
  }
  const gaps=[]
  const returned=async()=>{
    await inspect(page,A)
    await hint.waitFor()
    assert.match(await hint.innerText(),/Review ended. Reopen/)
    assert.equal(await field.count(),0)
    await page.waitForFunction(()=>document.activeElement.tagName==='SUMMARY')
    const state=await summary.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return [el===document.activeElement,el.parentElement.open,
        box.top-document.getElementById('nav').getBoundingClientRect().bottom,
        innerHeight-box.bottom,document.documentElement.scrollWidth<=innerWidth]
    })
    assert.deepEqual([state[0],state[1],state[4]],[true,false,true])
    assert.ok(state[2]>=8 && state[3]>=0,JSON.stringify(state))
    gaps.push(state.slice(2,4))
  }
  await reopen('r2')
  const reads=await page.evaluate(()=>window.reads)
  await field.fill('   ')
  await action.press('Enter')
  assert.match(await result.innerText(),/Enter a title/)
  const title='<strong>Review dates</strong> '+ 'a'.repeat(96)
  await field.fill(title)
  await page.keyboard.press('Tab')
  assert.ok(await action.evaluate(el=>el===document.activeElement))
  await page.keyboard.press('Enter')
  assert.ok((await result.innerText()).includes(title))
  assert.equal(await result.locator('strong').count(),0)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await field.fill('A second idea')
  assert.equal(await result.innerText(),'')
  await action.tap()
  assert.match(await result.innerText(),/A second idea/)
  assert.equal(await page.evaluate(()=>window.reads),reads)
  await page.evaluate(()=>{
    const list=sg.vfs.list
    sg.vfs.list=async()=>{
      await new Promise(resolve=>{window.resume=resolve})
      sg.vfs.list=list
      return list()
    }
  })
  await tap()
  await page.waitForFunction(()=>!!window.resume)
  assert.equal(await field.count(),0)
  assert.equal(await page.locator('.task-panel details').count(),0)
  await page.evaluate(()=>window.resume())
  await returned()
  await reopen('r2')
  await page.evaluate(path=>{window.data[path]=window.data[path].replace('r2','r3')},path)
  await refresh(page)
  await returned()
  await reopen('r3')
  for(const fail of [[other],[path,other]]){
    await page.evaluate(list=>{window.fail=list},fail)
    await refresh(page)
    await inspect(page,A,0)
    assert.equal(await page.locator('.title-trial,.review-hint,.task-panel details').count(),0)
  }
  await page.evaluate(({path,text})=>{window.fail=[];window.data[path]=text},{path,text:files[path]})
  await refresh(page)
  await returned()
  await reopen('r2')
  await field.fill('Forget this')
  await summary.press('Enter')
  await field.waitFor({state:'detached'})
  await reopen('r2')
  await page.evaluate(()=>{window.data={'manifest.json':window.data['manifest.json']}})
  await refresh(page)
  await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent.startsWith('0 open'))
  assert.equal(await page.locator('.title-trial,.review-hint,.task-panel details').count(),0)
  await page.close()
`
writeFileSync('run-visible.mjs',harness+body+original.slice(end)
  .replace('retryGap,blockedGap,returns,expired:rejections','gaps'))
