import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
const {chromium} = createRequire(import.meta.url)('playwright')
const url = new URL('./report.html', import.meta.url).href
const base = 'Matches original', draft = 'Matches draft', stale = 'Task changed'
// In each pair, Monday comes first. The working file precedes the local commit.
const cases = [
  ['initial',false,'r2','r2',base,base,base,base],
  ['before commit',true,'r2','r2',draft,stale,base,base],
  ['after commit',false,'r2','r2',draft,stale,draft,stale],
  ['evidence pending',true,'r3','r2',stale,stale,draft,stale],
  ['evidence committed',false,'r3','r3',stale,stale,stale,stale]
]
const browser = await chromium.launch(process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {})
const errors = []
let count = 0
try {
  for (const width of [320,390,760,1366]) {
    const page = await browser.newPage({viewport:{width,height:800}, hasTouch:width<600})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',req=>{ if(req.url() !== url) errors.push('Unexpected request') })
    await page.context().setOffline(true)
    await page.goto(url)
    const stage = page.getByLabel('Replay stage'), layout = page.getByLabel('Task folder')
    const rows = JSON.parse(await page.locator('#observations').textContent())
    assert.equal(rows.length,10)
    if (process.argv[2]) assert.deepEqual(rows,JSON.parse(readFileSync(process.argv[2],'utf8')))
    assert.equal(await stage.inputValue(),'evidence pending')
    assert.equal(await layout.inputValue(),'crm')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'stage')
    await page.keyboard.press('ArrowUp')
    assert.equal(await stage.inputValue(),'after commit')
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'layout')
    await page.keyboard.press('ArrowDown')
    assert.equal(await layout.inputValue(),'board')
    for (const root of ['crm','board']) {
      await layout.selectOption(root)
      for (const [step,diff,w,c,...values] of cases) {
        await stage.selectOption(step)
        assert.equal(await page.textContent('h1'),diff ?
          'Working file differs from local commit' : 'Working file matches local commit')
        assert.equal(await page.textContent('#guidance'),diff ?
          'Review the working change before making another proposal.' : 'Both reads contain the same task record.')
        assert.deepEqual(await page.locator('h2').allTextContents(),['Working file','Local commit'])
        assert.deepEqual(await page.locator('.revision').allTextContents(),['Evidence '+w,'Evidence '+c])
        assert.deepEqual(await page.locator('dt').allTextContents(),Array(2).fill(['Confirm Monday','Confirm Friday']).flat())
        assert.deepEqual(await page.locator('dd').allTextContents(),values)
        assert.equal(await page.textContent('footer strong'),'Remote save unverified')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
        count++
      }
    }
    // Invalidate the selected row after a successful render. Never retain old labels.
    const current = rows.find(r=>r.root==='board' && r.step==='evidence committed')
    for (const bad of [[],[current,current],[{...current,working:'r2'}],
        [{...current,results:[current.results[0],{state:'unavailable'}]}]]) {
      await page.evaluate(data=>{
        document.getElementById('observations').textContent=JSON.stringify(data)
        document.getElementById('layout').dispatchEvent(new Event('change'))
      },bad)
      assert.equal(await page.textContent('h1'),'Comparison unavailable')
      assert.equal(await page.locator('article').count(),0)
      assert.equal(await page.textContent('footer strong'),'Remote save unverified')
      await page.reload()
      await layout.selectOption('board')
      await stage.selectOption('evidence committed')
      assert.equal(await page.locator('article').count(),2)
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  assert.equal(count,40)
  console.log('40 offline comparisons, 16 unavailable cases and four keyboard passes verified.')
  if (process.argv[2]) console.log('All ten embedded rows match the fresh observations.')
} finally {
  await browser.close()
}
