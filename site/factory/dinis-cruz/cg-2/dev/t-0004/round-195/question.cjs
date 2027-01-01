const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { presentations, expectTitle } = require('../round-193/manifest.cjs')
const [tmp, copy] = process.argv.slice(2)
const host = require(path.join(tmp, 'host.cjs'))
const load = name => import(pathToFileURL(path.join(copy, name + '.mjs')))
const linked = 'subvaults/crm-ui/', fallback = 'crm-ui-fallback/'

async function namedDone(root) {
  const { example } = await load('example')
  const { reviewCopy } = await load('review-copy')
  const { verifyRead } = await load('verify-read')
  const input = example(root, 'done')
  const { datasetId, path: source } = input.current
  const review = await reviewCopy(input)
  const saved = review.saveCopy(input, review.preview)
  const { data } = presentations(saved.files).find(x => x.named)
  const check = await verifyRead({
    list: async () => Object.keys(data).map(path => ({ path })),
    readText: async p => data[p]
  }, { datasetId, path: source, recordRevision: 'v2' }, saved.check, saved.reviewedPaths, saved.reviewedManifest)
  assert.equal(check.total, 2)
  assert.equal(check.report.recordedStage, 'done')
  assert.equal(check.report.owner, 'Design')
  assert.equal(check.report.next, 'Confirm both dates')
  return data
}

async function openQuestion(page) {
  const key = async (key, id) => {
    await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => document.activeElement.id), id)
  }
  await key('Enter', 'ask-q')
  await page.waitForTimeout(125)
  const measurement = await page.evaluate(() => {
    const q = document.querySelector('#ask-q'), panel = document.querySelector('#ask')
    const r = q.getBoundingClientRect(), frame = panel.getBoundingClientRect()
    const css = getComputedStyle(q)
    const ring = parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset)
    const top = r.top - ring, bottom = r.bottom + ring
    return {
      focus: q === document.activeElement, ring, top, bottom, scroll: panel.scrollTop,
      clipped: top < Math.max(0, frame.top) || bottom > Math.min(innerHeight, frame.bottom) ||
        r.left - ring < Math.max(0, frame.left) || r.right + ring > Math.min(innerWidth, frame.right)
    }
  })
  assert.ok(measurement.focus && measurement.ring > 0)
  await key('Escape', 'ask-toggle')
  assert.ok(await page.locator('#ask').isHidden())
  return measurement
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const errors = [], baseline = new Map()
  try {
    const inputs = { crm: await namedDone('crm'), board: await namedDone('board') }
    for (const mode of ['dev', 'header', 'drawer', 'combined', 'fixed']) {
      const read = file => fs.readFileSync(path.join(tmp, mode, 'vov', file), 'utf8')
      const loader = read('loader/index.html')
      const assets = base => Object.fromEntries(['app.css', 'app.js', 'version.json'].map(name => [base + name, read('crm-ui/' + name)]))
      for (const [width, height] of [[568,320], [320,568], [390,844], [1366,780]]) {
        for (const [root, data] of Object.entries(inputs)) for (const base of [linked, fallback]) {
          const page = await browser.newPage({ viewport: { width, height } })
          page.setDefaultTimeout(6000)
          page.on('pageerror', e => errors.push(e.message))
          await page.route('**/*', route => route.request().url() === 'https://copy.invalid/'
            ? route.fulfill({ contentType: 'text/html', body: loader }) : route.abort())
          await page.addInitScript(host, [data, base === linked ? { ...assets(linked), ...assets(fallback) } : assets(fallback), true])
          await page.goto('https://copy.invalid/')
          await page.waitForFunction(() => document.querySelector('#task-status')?.textContent === '1 open task in the listed files.')
          await expectTitle(page, true)
          assert.equal(await page.evaluate(() => window.__crmUiFrom), base)
          assert.equal(await page.locator('.task-list details').count(), 1)
          assert.equal(await page.locator('.task-list details').getAttribute('data-path'), root + '/tasks/t-0043.json')
          await page.keyboard.press('Tab')
          assert.equal(await page.evaluate(() => document.activeElement.id), 'ask-toggle')
          const first = await openQuestion(page), reopen = await openQuestion(page)
          console.log(JSON.stringify({ mode, root, base, width, first, reopen }))
          const key = [width, root, base].join('/')
          if (mode === 'combined') baseline.set(key, { first, reopen })
          if (mode === 'fixed') {
            assert.ok(!first.clipped && !reopen.clipped, key)
            const old = baseline.get(key)
            if (!old.first.clipped) assert.deepEqual(first, old.first)
            if (!old.first.clipped && !old.reopen.clipped) assert.deepEqual(reopen, old.reopen)
          } else if (width === 568) assert.ok(first.clipped, 'Control no longer reproduces ' + mode)
          await page.close()
        }
      }
    }
    assert.equal(baseline.size, 16)
    assert.deepEqual(errors, [])
    console.log('PASS 80 first opens and 80 reopens')
  } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
