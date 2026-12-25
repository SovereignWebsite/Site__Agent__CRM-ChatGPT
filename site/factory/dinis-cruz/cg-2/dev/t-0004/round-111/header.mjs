// Reuse the round 110 host with both asset sets pinned by visible.mjs.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const source=readFileSync('run-visible.mjs','utf8')
const start=source.indexOf('  const summary=page.locator(')
const end=source.indexOf('  await page.close()',start)
assert.ok(start>0 && end>start)
const cases=String.raw`
  const fixed=process.argv[3]==='combined'
  const ask=page.locator('#ask-toggle')
  const focus=async selector=>page.waitForFunction(s=>document.activeElement===document.querySelector(s),selector)
  const measure=async()=>page.evaluate(()=>{
    const button=document.getElementById('ask-toggle')
    const box=button.getBoundingClientRect()
    const style=getComputedStyle(button)
    const edge=parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset)
    const hits=[]
    for(const id of ['title','about','sub']){
      const el=document.getElementById(id)
      if(el.hidden)continue
      const range=document.createRange()
      range.selectNodeContents(el)
      for(const r of range.getClientRects()){
        const dx=Math.min(box.right,r.right)-Math.max(box.left,r.left)
        const dy=Math.min(box.bottom,r.bottom)-Math.max(box.top,r.top)
        if(dx>-edge && dy>-edge)hits.push([id,Number(dx.toFixed(1)),Number(dy.toFixed(1))])
      }
    }
    return {hits,height:box.height,edge,overflow:document.documentElement.scrollWidth-innerWidth,
      visible:box.top>=edge && box.bottom+edge<=innerHeight && box.left>=edge && box.right+edge<=innerWidth}
  })
  const samples=[]
  const check=async variant=>{
    await focus('#ask-toggle')
    const m=await measure()
    assert.ok(m.edge>0 && m.height>=44 && m.visible,JSON.stringify(m))
    assert.match(await page.locator('#sub').innerText(),/read-only/)
    if(fixed){
      assert.deepEqual(m.hits,[])
      assert.equal(m.overflow,0)
    }else if(variant==='initial' && width<400){
      assert.ok(m.hits.some(([id,x,y])=>id==='sub' && x>0 && y>0),JSON.stringify(m))
    }
    const n=await page.evaluate(()=>window.reads)
    await page.keyboard.press('Enter')
    await focus('#ask-q')
    await page.keyboard.press('Escape')
    await focus('#ask-toggle')
    assert.equal(await page.evaluate(()=>window.reads),n)
    assert.deepEqual(await measure(),m)
    samples.push({variant,...m})
  }
  await page.keyboard.press('Tab')
  await check('initial')
  await page.evaluate(()=>{
    const m=JSON.parse(window.data['manifest.json'])
    m.name='Example'+'W'.repeat(58)
    m.about='Review the evidence before changing the title.'
    window.data['manifest.json']=JSON.stringify(m)
  })
  await refresh(page)
  await inspect(page,A)
  assert.equal((await page.locator('#title').innerText()).includes('W'.repeat(58)),true)
  assert.ok(await page.locator('#about').isVisible())
  await page.locator('.task-head button').press('Home')
  await ask.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  await check('long')
  const summary=page.locator('details[data-path="'+path+'"] summary')
  await summary.press('Enter')
  await page.getByLabel('Proposed title').waitFor()
  const details=await summary.locator('..').innerText()
  for(const expected of ['Design','Select two dates before review.',path,'Evidence revision r2'])
    assert.ok(details.includes(expected),expected)
`
const out=source.slice(0,start)+cases+source.slice(end)
writeFileSync('run-header.mjs',out
  .replace('surface,gaps}', 'surface,samples}')
  .replace('[320,390,1366]', '[320,390,760,1366]')
  .replace('width===320?568','(width===320||width===760)?568'))
