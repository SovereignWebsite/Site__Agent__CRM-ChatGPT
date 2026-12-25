import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {copy} from './copies.mjs'
import {checkDownload} from './check-download.mjs'
import * as crm from './dev/crm/model/crm.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const title='Compare  two dates — café ☕'
const encode=obj=>JSON.stringify(obj,null,2)+'\n'
function compare(root,json) {
  const source=copy(root)
  const {path,other}=source
  const check=(s,bytes=json,id='alpha001')=>checkDownload(crm,id,s,bytes)
  const draft=JSON.parse(json)
  assert.equal(draft.baseText,source.files[path])
  const original=JSON.parse(draft.baseText)
  const proposed=JSON.parse(draft.text)
  assert.equal(proposed.title,title)
  assert.deepEqual(proposed.x_flags,original.x_flags)
  assert.deepEqual(proposed.x_evidence,original.x_evidence)
  assert.deepEqual(proposed.history.slice(0,-1),original.history)
  assert.equal(check(source),'same base')
  const changed=copy(root)
  changed.files[path]=changed.files[path].replace('r2','r3')
  assert.equal(check(changed),'source changed')
  const replay=copy(root)
  replay.files[path]=draft.text
  assert.equal(check(replay),'same text')
  assert.equal(crm.readVault(replay.files).tasks.find(t=>t.id==='t-0042').title,title)
  assert.equal(replay.files[other],source.files[other])
  const missing=copy(root)
  delete missing.files[other]
  assert.throws(()=>check(missing),/Incomplete task read/)
  assert.throws(()=>check(source,json,'bravo002'),/Different source/)
  assert.throws(()=>check(copy(root==='crm'?'board':'crm')),/original path/)
  const altered=encode({...draft,text:encode({...proposed,next_step:'Unexpected'})})
  assert.throws(()=>check(source,altered),/Unexpected draft delta/)
  replay.files[path]=JSON.parse(altered).text
  assert.throws(()=>check(replay,altered),/Unexpected draft delta/)
  assert.throws(()=>check(source,json.replace('"ref":','"ref": "other", "ref":')),/format/)
  assert.deepEqual(source,copy(root))
}

async function exercise(root,url) {
  const page=await browser.newPage({viewport:{width:320,height:568},acceptDownloads:true})
  page.setDefaultTimeout(4000)
  const errors=[], downloads=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('download',d=>downloads.push(d.suggestedFilename()))
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.goto(url)
  const {path,files}=copy(root)
  const summary=page.locator('details[data-path="'+path+'"] summary')
  const field=page.getByLabel('Proposed title')
  const preview=page.getByRole('button',{name:'Preview title'})
  const button=page.getByRole('button',{name:'Download draft JSON'})
  async function download() {
    const [file]=await Promise.all([page.waitForEvent('download'),button.press('Enter')])
    assert.equal(await file.failure(),null)
    return readFileSync(await file.path(),'utf8')
  }
  await summary.press('Enter')
  await field.fill('sk-'+'x'.repeat(28))
  await preview.press('Enter')
  assert.match(await page.locator('#title-review-result').innerText(),/hidden text/)
  assert.equal(await button.count(),0)
  await field.fill(title)
  await preview.press('Enter')
  assert.ok((await page.locator('#title-review-result').innerText()).includes(title))
  const json=await download()
  assert.equal(await download(),json)
  assert.equal(await page.evaluate(p=>RAWTEXT[p],path),files[path])
  await field.fill('Changed')
  await field.fill(title)
  assert.equal(await button.count(),0)
  await preview.press('Enter')
  await button.waitFor()
  await page.evaluate(p=>{RAWTEXT[p]=RAWTEXT[p].replace('r2','r3')},path)
  await button.press('Enter')
  assert.match(await summary.innerText(),/Review unavailable/)
  assert.equal(await button.count(),0)
  assert.ok(await summary.evaluate(el=>el===document.activeElement))
  for(const revision of ['r2','r3']) {
    await page.locator('.task-head button').press('Enter')
    await summary.press('Enter')
    assert.equal(await field.inputValue(),'')
    assert.equal(await button.count(),0)
    assert.equal(await page.locator('.title-trial strong').innerText(),'Evidence revision '+revision)
    await field.fill(title)
    await preview.press('Enter')
    await button.waitFor()
  }
  await page.close()
  assert.deepEqual(errors,[])
  assert.deepEqual(downloads,Array(2).fill('t-0042.draft.json'))
  compare(root,json)
  console.log(root,'passed: repeat download, edit reset, stale refusal, refresh, same base / source changed / same text, six refusals')
}
try {
  for(const [root,file] of [['crm','practice.html'],['board','board.html']])
    await exercise(root,pathToFileURL(file).href)
} finally {await browser.close()}
