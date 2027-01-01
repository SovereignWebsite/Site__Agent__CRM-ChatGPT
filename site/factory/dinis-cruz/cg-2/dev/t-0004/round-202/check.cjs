const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
const {join} = require("node:path")
const tmp = process.argv[2]

async function measure(page, text, selection) {
  await page.waitForTimeout(250)
  const state = await page.evaluate(expected => {
    const q = document.querySelector('#ask-q')
    const r = q.getBoundingClientRect(), style = getComputedStyle(q)
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
    const box = document.querySelector('#ask').getBoundingClientRect()
    if (ring <= 0 || r.top-ring < box.top || r.bottom+ring > box.bottom ||
        r.left-ring < box.left || r.right+ring > box.right) throw Error('Clipped focus ring')
    return {focus: document.activeElement.id, intact: q.value === expected,
      range: [q.selectionStart, q.selectionEnd, q.selectionDirection],
      visible: r.top >= ring && r.bottom + ring <= innerHeight && r.left >= ring && r.right + ring <= innerWidth,
      gap: q.scrollHeight - q.clientHeight - q.scrollTop, scroll: q.scrollTop}
  }, text)
  assert.equal(state.focus,'ask-q')
  assert.ok(state.intact && state.visible,JSON.stringify(state))
  assert.deepEqual(state.range,selection)
  return state
}

const prefix = 'Check the sample draft before sharing. '.repeat(34)
const text = prefix+'Pilot  '
const selection = [prefix.length,text.length,'backward']

async function run(page, mode, root, source, width, kind) {
  const key = k => page.keyboard.press(k)
  const file = join(tmp,[mode,root,source].join('-')+'.html')
  await page.setViewportSize({width,height:844})
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent==='1 open task in the listed files.')
  assert.equal(await page.evaluate(()=>window.__crmUiFrom),source==='linked'?'subvaults/crm-ui/':'crm-ui-fallback/')
  assert.equal(await page.locator('.task-list details').getAttribute('data-path'),root+'/tasks/t-0043.json')
  await key('Tab')
  await key('Enter')
  const q = page.locator('#ask-q')
  await key('Control+a')
  await page.keyboard.insertText(text)
  await key('Control+End')
  await key('Control+Shift+ArrowLeft')
  await measure(page,text,selection)
  async function close() {
    await key('Escape')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'ask-toggle')
  }
  const closed = kind.startsWith('closed')
  if (kind!=='closed-edit') {
    await q.evaluate(el=>{el.scrollTop=0})
    assert.equal((await measure(page,text,selection)).scroll,0)
  }
  if (kind==='resume') {
    await q.evaluate(el=>{el.scrollTop=el.scrollHeight})
    assert.equal((await measure(page,text,selection)).gap,0)
  }
  if (closed) await close()
  await page.setViewportSize({width:568,height:320})
  await page.waitForTimeout(250)
  await page.setViewportSize({width:320,height:240})
  if (closed) await key('Enter')
  const result = await measure(page,text,selection)
  console.log(mode,root,source,width,kind,result.gap,result.scroll)
  if (kind==='closed-read' || (kind==='open-read' && mode==='candidate')) {
    assert.equal(result.scroll,0)
    assert.ok(result.gap>100)
  } else {
    assert.ok(Math.abs(result.gap)<=1)
    assert.ok(result.scroll>100)
  }
  await close()
  await key('Enter')
  assert.equal(await q.inputValue(),text)
  assert.ok(await page.locator('#ask-go').isDisabled())
  assert.equal(await page.locator('.ask-answers li').count(),0)
  await close()
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const errors = []
    const page = await browser.newPage({offline:true})
    page.setDefaultTimeout(6000)
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if (!r.url().startsWith('file:')) errors.push(r.resourceType())})
    for (const width of [390,1366]) for (const root of ['board','crm']) {
      for (const source of ['linked','fallback']) {
        for (const mode of ['previous','candidate']) {
          for (const kind of ['open-read','closed-read','closed-edit']) await run(page,mode,root,source,width,kind)
        }
        await run(page,'candidate',root,source,width,'resume')
      }
    }
    assert.deepEqual(errors,[])
    console.log('PASS',browser.version(),'16 open, 32 closed, 8 resume')
  } finally {await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
