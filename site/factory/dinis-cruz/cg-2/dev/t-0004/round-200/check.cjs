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

const prefix = 'Sample words for a long question. '.repeat(30)
const cases = {
  keyboard:'Example ', plain:'Example', multiple:'café   ',
  words:'two words ', line:'Example\n', tab:'Example\t',
  wide:'Example'+' '.repeat(150), long:'Example ', token:'t'.repeat(800)
}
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
  assert.equal(await q.inputValue(),prefix+cases.keyboard)
  const text = prefix+cases[kind], start = kind==='long'?12:prefix.length
  const preserve = !['keyboard','plain','multiple'].includes(kind)
  await key('Control+a')
  await page.keyboard.insertText(text)
  if (kind==='keyboard') {
    await key('Control+End')
    await key('Control+Shift+ArrowLeft')
  } else {
    await q.evaluate((el,{start,preserve})=>{
      el.setSelectionRange(start,el.value.length,'backward')
      if (preserve) el.scrollTop = 0
    },{start,preserve})
  }
  const range = [start,text.length,'backward']
  const before = await measure(page,text,range)
  if (preserve) assert.equal(before.scroll,0)
  await page.setViewportSize({width:320,height:240})
  const result = await measure(page,text,range)
  console.log(mode,root,source,width,kind,'gap',result.gap,'scroll',result.scroll)
  if (preserve) {
    assert.equal(result.scroll,0)
    assert.ok(result.gap>100)
  } else if (mode==='control') assert.ok(result.gap>80)
  else assert.ok(Math.abs(result.gap)<=1)
  await key('Enter')
  assert.equal(await q.inputValue(),text)
  await key('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'ask-toggle')
  await key('Enter')
  assert.equal(await q.inputValue(),text)
  assert.ok(await page.locator('#ask-go').isDisabled())
  assert.equal(await page.locator('.ask-answers li').count(),0)
  await key('Escape')
}
async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage({offline:true})
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if (!r.url().startsWith('file:')) errors.push(r.resourceType())})
    for (const width of [390,1366]) for (const root of ['board','crm']) {
      for (const source of ['linked','fallback']) for (const mode of ['control','candidate']) {
        await run(page,mode,root,source,width,'keyboard')
      }
    }
    for (const kind of Object.keys(cases).slice(1)) await run(page,'candidate','board','linked',390,kind)
    assert.deepEqual(errors,[])
    console.log('PASS',browser.version(),'8 controls, 8 matching candidates, 8 selection checks')
  } finally {await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
