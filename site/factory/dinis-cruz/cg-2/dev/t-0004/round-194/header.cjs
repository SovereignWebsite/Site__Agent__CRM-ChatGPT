const assert = require('node:assert/strict')
const seen = new WeakSet()

async function checkHeader(page, named) {
  const first = !seen.has(page)
  const result = await page.evaluate(() => {
    const ask = document.querySelector('#ask-toggle').getBoundingClientRect()
    const sub = document.querySelector('#sub')
    const hits = []
    for (const element of document.querySelectorAll('header > :not(button)')) {
      const range = document.createRange()
      range.selectNodeContents(element)
      for (const r of range.getClientRects()) {
        const w = Math.min(ask.right, r.right) - Math.max(ask.left, r.left)
        const h = Math.min(ask.bottom, r.bottom) - Math.max(ask.top, r.top)
        if (w > 0 && h > 0) hits.push([element.id, +w.toFixed(2), +h.toFixed(2)])
      }
    }
    return {width:innerWidth, hits, height:ask.height, access:sub.innerText.includes('read-only view')}
  })
  assert.ok(result.access && result.height >= 44, JSON.stringify(result))
  if (process.env.HEADER_CASE === 'control') {
    if (first && named && result.width === 320) {
      assert.ok(result.hits.some(([id]) => id === 'sub'), 'Expected the known dev overlap')
      console.log('CONTROL', JSON.stringify(result.hits))
    }
  } else {
    assert.deepEqual(result.hits, [], JSON.stringify(result))
  }
  if (!first) return
  seen.add(page)
  for (const [key, expected] of [['Tab','ask-toggle'], ['Enter','ask-q'], ['Escape','ask-toggle']]) {
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => document.activeElement.id), expected, key)
  }
  assert.ok(await page.locator('#ask').isHidden())
}
module.exports = checkHeader
