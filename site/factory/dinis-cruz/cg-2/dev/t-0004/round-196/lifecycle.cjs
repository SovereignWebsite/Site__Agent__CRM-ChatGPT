// Isolate drawer-only changes from window and visual viewport events.
const { chromium } = require('playwright')
const path = require('node:path')
const assert = require('node:assert/strict')

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.setContent(`<style>
      body {margin:0} aside {position:fixed; top:8px; bottom:12px; overflow:auto; width:300px}
      textarea {display:block; margin:290px 10px 500px; outline:3px solid blue; outline-offset:2px}
      button {position:absolute; top:0}
    </style><aside><button>Close</button><textarea>Example</textarea></aside>`)
    await page.addScriptTag({ path: path.join(__dirname, 'watch.js') })
    const result = await page.evaluate(async () => {
      const panel = document.querySelector('aside'), q = document.querySelector('textarea')
      const other = document.querySelector('button')
      const settle = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      q.focus()
      const stop = watchQuestion(panel, q)
      await settle()
      const initial = panel.scrollTop
      panel.style.height = '320px'
      await settle()
      const r = q.getBoundingClientRect(), p = panel.getBoundingClientRect()
      const revealed = panel.scrollTop > 0 && r.top - 5 >= p.top && r.bottom + 5 <= p.bottom
      other.focus()
      panel.scrollTop = 0
      panel.style.height = '240px'
      await settle()
      const untouched = document.activeElement === other && panel.scrollTop === 0
      q.focus({preventScroll:true})
      // Cancel a pending focus callback and then trigger all resize sources.
      stop()
      panel.scrollTop = 0
      panel.style.height = '200px'
      Object.defineProperty(visualViewport, 'height', {value:200, configurable:true})
      for (const target of [window, visualViewport]) target.dispatchEvent(new Event('resize'))
      visualViewport.dispatchEvent(new Event('scroll'))
      await settle()
      return { initial, revealed, untouched, after:panel.scrollTop, top:panel.style.top, bottom:panel.style.bottom }
    })
    assert.deepEqual(result, {initial:0, revealed:true, untouched:true, after:0, top:'', bottom:''})
    console.log('PASS drawer-only resize, focus elsewhere, cancellation and style restoration')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
