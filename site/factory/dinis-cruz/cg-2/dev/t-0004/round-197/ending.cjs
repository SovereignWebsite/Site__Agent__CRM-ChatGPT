const { chromium, assert, fs, path, tmp, host, linked, fallback, namedDone, expectTitle } = require('./setup.cjs')

const draft = 'Sample words for a long question. '.repeat(25) + 'Example'
assert.equal(draft.length, 857)

async function read(page, text) {
  await page.waitForTimeout(250)
  const result = await page.evaluate(expected => {
    const q = document.querySelector('#ask-q')
    const style = getComputedStyle(q)
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
    const r = q.getBoundingClientRect()
    return {
      focused: q === document.activeElement, intact: q.value === expected,
      visible: r.top >= ring && r.bottom + ring <= innerHeight && r.left >= ring && r.right + ring <= innerWidth,
      range: [q.selectionStart, q.selectionEnd, q.selectionDirection],
      gap: q.scrollHeight - q.clientHeight - q.scrollTop, scroll: q.scrollTop
    }
  }, text)
  assert.ok(result.focused && result.intact && result.visible, JSON.stringify(result))
  return result
}

async function exercise(page, width, mode, kind) {
  const text = kind === 'grapheme' ? draft + 'e\u0301' : draft
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'ask-q')
  await page.keyboard.insertText(text)
  if (kind === 'letter') await page.keyboard.press('Shift+ArrowLeft')
  if (kind === 'backward' || kind === 'grapheme') {
    await page.evaluate(start => {
      const q = document.querySelector('#ask-q')
      q.setSelectionRange(start, q.value.length, 'backward')
      if (start === 12) q.scrollTop = 0
    }, kind === 'backward' ? 12 : draft.length)
  }
  const first = await read(page,text)
  const start = {letter:856, caret:857, backward:12, grapheme:857}[kind]
  assert.deepEqual(first.range.slice(0,2), [start,text.length])
  if (kind !== 'caret') assert.equal(first.range[2], 'backward')
  await page.setViewportSize({width, height:320})
  const low = await read(page,text)
  await page.setViewportSize({width:320, height:240})
  const narrow = await read(page,text)
  for (const r of [low,narrow]) assert.deepEqual(r.range,first.range)
  if (kind === 'backward') {
    assert.equal(narrow.scroll,0)
    assert.ok(narrow.gap > 100)
  } else {
    if (mode === 'control' && kind === 'letter') assert.ok(narrow.gap > 80, 'Missing Design control')
    if (mode === 'watched') assert.ok(narrow.gap <= 1, JSON.stringify(narrow))
  }
  if (kind === 'caret') {
    await page.evaluate(() => { document.querySelector('#ask-q').scrollTop = 0 })
    await page.setViewportSize({width:320,height:300})
    const manual = await read(page,text)
    assert.deepEqual(manual.range,first.range)
    assert.equal(manual.scroll,0)
  }
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => document.activeElement.id),'ask-toggle')
  return narrow.gap
}

async function main() {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM})
  const errors = []
  let count = 0
  try {
    const inputs = {crm:await namedDone('crm'),board:await namedDone('board')}
    for (const mode of ['control','watched']) {
      const readFile = file => fs.readFileSync(path.join(tmp,mode,'vov',file),'utf8')
      const loader = readFile('loader/index.html')
      const assets = base => Object.fromEntries(['app.css','app.js','version.json'].map(name => [base + name, readFile('crm-ui/' + name)]))
      for (const [width,height,kind] of [[390,844,'letter'],[568,320,'letter'],[1366,780,'letter'],
        [390,844,'backward'],[390,844,'caret'],[390,844,'grapheme']]) {
        const gaps = []
        for (const [root,data] of Object.entries(inputs)) for (const base of [linked,fallback]) {
          const page = await browser.newPage({viewport:{width,height}})
          page.setDefaultTimeout(6000)
          page.on('pageerror',e => errors.push(e.message))
          await page.route('**/*',route => route.request().url() === 'https://copy.invalid/'
            ? route.fulfill({contentType:'text/html', body:loader}) : route.abort())
          await page.addInitScript(host,[data,base === linked ? {...assets(linked),...assets(fallback)} : assets(fallback),true])
          await page.goto('https://copy.invalid/')
          await page.waitForFunction(() => document.querySelector('#task-status')?.textContent === '1 open task in the listed files.')
          await expectTitle(page,true)
          assert.equal(await page.evaluate(() => window.__crmUiFrom),base)
          assert.equal(await page.locator('.task-list details').getAttribute('data-path'),root + '/tasks/t-0043.json')
          gaps.push(await exercise(page,width,mode,kind))
          await page.close()
          count++
        }
        console.log('END',mode,width,kind,gaps)
      }
    }
    assert.equal(count,48)
    assert.deepEqual(errors,[])
    console.log('PASS 48 reflow checks')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
