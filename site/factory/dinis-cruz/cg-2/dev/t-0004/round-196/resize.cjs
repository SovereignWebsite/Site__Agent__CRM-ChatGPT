const { chromium, assert, fs, path, tmp, host, linked, fallback, namedDone, expectTitle } = require('./setup.cjs')

async function measure(page) {
  await page.waitForTimeout(250)
  const state = await page.evaluate(() => {
    const q = document.querySelector('#ask-q'), drawer = document.querySelector('#ask')
    const box = q.getBoundingClientRect(), panel = drawer.getBoundingClientRect()
    const style = getComputedStyle(q), v = visualViewport
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
    const top = box.top - ring, bottom = box.bottom + ring
    return {
      top, bottom, ring, scroll: drawer.scrollTop,
      clipped: top < Math.max(panel.top, v.offsetTop) || bottom > Math.min(panel.bottom, v.offsetTop + v.height) ||
        box.left - ring < Math.max(panel.left, 0) || box.right + ring > Math.min(panel.right, innerWidth),
      focus: document.activeElement.id, text: q.value, selection: [q.selectionStart, q.selectionEnd]
    }
  })
  assert.equal(state.focus, 'ask-q')
  assert.equal(state.text, 'Example')
  assert.deepEqual(state.selection, [6, 7])
  assert.ok(state.ring > 0)
  return state
}

async function overlay(page, height, offsetTop, event) {
  // Synthetic visual viewport only. Leave the layout viewport unchanged.
  await page.evaluate(([height, offsetTop, event]) => {
    Object.defineProperties(visualViewport, {
      height: { value: height, configurable: true }, offsetTop: { value: offsetTop, configurable: true }
    })
    visualViewport.dispatchEvent(new Event(event))
  }, [height, offsetTop, event])
}

async function escape(page) {
  await page.keyboard.press('Escape')
  assert.deepEqual(await page.evaluate(() => {
    const panel = document.querySelector('#ask')
    return [document.activeElement.id, panel.hidden, panel.style.top, panel.style.bottom]
  }), ['ask-toggle', true, '', ''])
}

async function exercise(page, mode, width, height) {
  const small = height === 320 ? 200 : 320
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'ask-q')
  await page.keyboard.type('Example')
  await page.keyboard.press('Shift+ArrowLeft')
  const initial = await measure(page)
  assert.ok(!initial.clipped)
  await page.setViewportSize({width, height: small})
  const resized = await measure(page)
  await page.setViewportSize({width, height})
  const restored = await measure(page)
  await escape(page)
  await page.keyboard.press('Enter')
  await page.evaluate(() => document.querySelector('#ask-q').setSelectionRange(6, 7))
  const reopened = await measure(page)
  await overlay(page, small, 0, 'resize')
  const keyboard = await measure(page)
  assert.equal(await page.evaluate(() => innerHeight), height)
  await overlay(page, small, 48, 'scroll')
  const moved = await measure(page)
  await escape(page)
  await overlay(page, height, 0, 'resize')
  await page.waitForTimeout(50)
  assert.deepEqual(await page.evaluate(() => [document.activeElement.id, document.querySelector('#ask-q').value]), ['ask-toggle','Example'])
  const results = {initial, resized, restored, reopened, keyboard, moved}
  if (mode === 'watched') {
    for (const [step, value] of Object.entries(results)) assert.ok(!value.clipped, JSON.stringify({width, step, value}))
  } else if (width === 390) {
    assert.ok(resized.clipped && keyboard.clipped, 'Expected both independent controls to reproduce')
  }
  return results
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors = [], baseline = new Map()
  try {
    const inputs = { crm: await namedDone('crm'), board: await namedDone('board') }
    for (const mode of ['fixed','watched']) {
      const read = file => fs.readFileSync(path.join(tmp, mode, 'vov', file), 'utf8')
      const loader = read('loader/index.html')
      const assets = base => Object.fromEntries(['app.css','app.js','version.json'].map(name => [base + name,read('crm-ui/' + name)]))
      for (const [width,height] of [[390,844],[568,320],[320,568],[1366,780]]) {
        for (const [root,data] of Object.entries(inputs)) for (const base of [linked,fallback]) {
          const page = await browser.newPage({viewport:{width,height}})
          page.setDefaultTimeout(6000)
          page.on('pageerror', e => errors.push(e.message))
          await page.route('**/*', route => route.request().url() === 'https://copy.invalid/'
            ? route.fulfill({contentType:'text/html',body:loader}) : route.abort())
          await page.addInitScript(host,[data, base === linked ? {...assets(linked),...assets(fallback)} : assets(fallback),true])
          await page.goto('https://copy.invalid/')
          await page.waitForFunction(() => document.querySelector('#task-status')?.textContent === '1 open task in the listed files.')
          await expectTitle(page,true)
          assert.equal(await page.evaluate(() => window.__crmUiFrom),base)
          assert.equal(await page.locator('.task-list details').getAttribute('data-path'),root + '/tasks/t-0043.json')
          const results = await exercise(page,mode,width,height)
          const key = [root,base,width].join('/')
          if (mode === 'fixed') baseline.set(key,results.initial)
          else assert.deepEqual(results.initial,baseline.get(key))
          console.log(JSON.stringify({mode,root,base,width,results}))
          await page.close()
        }
      }
    }
    assert.equal(baseline.size,16)
    assert.deepEqual(errors,[])
    console.log('PASS 16 controls and 16 watched pages')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
