const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
const [control, candidate] = process.argv.slice(2)

async function measure(page, text, selection) {
  await page.waitForTimeout(250)
  const state = await page.evaluate(expected => {
    const q = document.querySelector('#ask-q')
    const r = q.getBoundingClientRect(), style = getComputedStyle(q)
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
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

async function run(page, file, width, kind) {
  const key = k => page.keyboard.press(k)
  await page.setViewportSize({width,height:844})
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent==='1 open task in the listed files.')
  await key('Tab')
  await key('Enter')
  const q = page.locator('#ask-q')
  const original = 'Sample words for a long question. '.repeat(25)+'Example'
  assert.equal(await q.inputValue(),original)
  let text = original, start = 850
  if (kind === 'word' || kind === 'letter') {
    await key('Control+End')
    await key(kind === 'word' ? 'Control+Shift+ArrowLeft' : 'Shift+ArrowLeft')
    if (kind === 'letter') start = 856
  } else {
    const suffix = {edited:' revised',accent:' café',joined:' 👩‍💻',long:' revised',token:' '+'t'.repeat(800)}[kind]
    await key('Control+End')
    await page.keyboard.insertText(suffix)
    text += suffix
    start = kind === 'long' ? 12 : original.length + 1
    await q.evaluate((el,start) => {
      el.setSelectionRange(start,el.value.length,'backward')
      if (start === 12 || el.value.length - start > 500) el.scrollTop = 0
    },start)
  }
  const range = [start,text.length,'backward']
  await page.setViewportSize({width,height:320})
  await measure(page,text,range)
  await page.setViewportSize({width:320,height:240})
  const result = await measure(page,text,range)
  if (kind === 'long' || kind === 'token') {
    assert.equal(result.scroll,0)
    assert.ok(result.gap > 100)
  } else if (file === control) {
    assert.ok(result.gap > 80, 'Expected the round 198 word control to reproduce')
  } else assert.ok(result.gap <= 1,JSON.stringify({kind,width,result}))
  await key('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'ask-toggle')
  await key('Enter')
  assert.equal(await q.inputValue(),text)
  assert.ok(await page.locator('#ask-go').isDisabled())
  assert.equal(await page.locator('.ask-answers li').count(),0)
  await key('Escape')
  console.log(file===control?'control':'candidate',width,kind,'gap',result.gap)
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage({offline:true})
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if (!r.url().startsWith('file:')) errors.push(r.resourceType())})
    for (const width of [390,1366]) {
      await run(page,control,width,'word')
      for (const kind of ['word','letter','edited','accent','joined','long','token']) await run(page,candidate,width,kind)
    }
    assert.deepEqual(errors,[])
    console.log('PASS two controls and fourteen candidate checks')
  } finally {await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
