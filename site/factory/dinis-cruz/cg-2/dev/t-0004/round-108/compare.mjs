// Reuse the round 107 offline host and matrix. Keep the checked asset hashes.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const harness=readFileSync('run-visible.mjs','utf8')
const start=harness.indexOf("  await field.fill('   ')")
const end=harness.indexOf('  await page.close()',start)
assert.ok(start>0 && end>start)
const cases=String.raw`
  const baseline=process.argv[3]==='baseline'
  const originalTitle=JSON.parse(files[path]).title
  const padded=' '+originalTitle+' '
  await field.fill(padded)
  await page.keyboard.press('Tab')
  assert.ok(await action.evaluate(el=>el===document.activeElement))
  await page.keyboard.press('Enter')
  if(baseline){
    assert.equal(await field.count(),0)
    assert.match(await hint.innerText(),/Review unavailable. Refresh tasks/)
    assert.ok(await summary.evaluate(el=>el===document.activeElement && el.parentElement.open))
    assert.equal(await page.evaluate(()=>window.reads),reads)
  }else{
    const correction=async expected=>{
      assert.equal(await field.inputValue(),expected)
      assert.equal(await hint.count(),0)
      assert.match(await result.innerText(),/matches the current title.*different title/i)
      assert.equal(await field.getAttribute('aria-invalid'),'true')
      assert.ok(await field.evaluate(el=>el===document.activeElement &&
        document.getElementById(el.getAttribute('aria-describedby'))===el.closest('.title-trial').querySelector('[role=status]')))
      const gap=await field.evaluate(el=>{
        const box=el.getBoundingClientRect()
        const note=el.closest('.title-trial').querySelector('[role=status]').getBoundingClientRect()
        return [box.top-document.getElementById('nav').getBoundingClientRect().bottom,innerHeight-note.bottom]
      })
      assert.ok(gap.every(n=>n>=0),JSON.stringify(gap))
      gaps.push(gap)
    }
    await correction(padded)
    for(const value of [originalTitle,'\u00a0'+originalTitle+'\u00a0']){
      await field.fill(value)
      assert.equal(await result.innerText(),'')
      assert.equal(await field.getAttribute('aria-invalid'),null)
      await action.tap()
      await correction(value)
    }
    await field.fill('Offer  two pilot dates')
    await action.press('Enter')
    assert.match(await result.textContent(),/Proposed title — Offer  two pilot dates/)
    assert.equal(await field.getAttribute('aria-invalid'),null)
    assert.equal(await page.evaluate(()=>window.reads),reads)
    await field.fill(padded)
    await action.press('Enter')
    await correction(padded)
    await tap()
    await returned()
    await reopen('r2')
    // Invalidate the actual loaded bytes without changing the pasted title.
    await field.fill(padded)
    await page.evaluate(path=>{RAWTEXT[path]=RAWTEXT[path].replace('r2','r3')},path)
    await action.press('Enter')
    assert.equal(await field.count(),0)
    assert.match(await hint.innerText(),/Review unavailable. Refresh tasks/)
    assert.ok(await summary.evaluate(el=>el===document.activeElement))
  }
`
writeFileSync('run-compare.mjs',harness.slice(0,start)+cases+harness.slice(end))
