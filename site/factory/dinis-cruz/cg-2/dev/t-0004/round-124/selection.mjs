// Run beside the generated practice viewer. Only --sgit uses local history.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {moveCases} from './move-cases.mjs'
import {verifyProposal} from './split-fixture.mjs'
import {checkDownload} from './check-download.mjs'
import * as crm from './dev/crm/model/crm.mjs'

const {chromium}=createRequire(import.meta.url)('playwright')
const local=process.argv.includes('--sgit')
const baseline=process.argv.includes('--baseline')
const generic='Cannot compare. Choose an unchanged practice download for this task and folder.'
const review=baseline?generic:'Cannot compare. This file names a different task folder. Review the current task before making a new draft.'
const matches='The original task matches.'
const stale='The task changed.'
const text=p=>readFileSync(p,'utf8')
const template=text('practice.html')
const errors=[]
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const dir=mkdtempSync(resolve('move-view-'))
async function open(snapshot,path,other,width,duplicate=false) {
  const data=/^  const \{files,path,other\}=.*$/gm
  assert.equal(template.match(data).length,1)
  const fixture=JSON.stringify({files:snapshot.files,path,other}).replaceAll('<','\\u003c')
  const file=join(dir,'index.html')
  writeFileSync(file,template.replace("vaultId:'alpha001'","vaultId:'"+snapshot.id+"'")
    .replace(data,()=> '  const {files,path,other}='+fixture))
  const url=pathToFileURL(file).href
  const page=await browser.newPage({viewport:{width,height:width===320?568:844},acceptDownloads:true})
  page.setDefaultTimeout(6000)
  page.on('pageerror',()=>errors.push('page error'))
  await page.route('**/*',r=>{
    if (r.request().url()===url) return r.continue()
    errors.push('unexpected request')
    return r.abort()
  })
  await page.goto(url)
  const field=page.getByLabel('Proposed title')
  const picker=page.getByLabel('Check a downloaded draft')
  if (duplicate) {
    await page.locator('#task-status').filter({hasText:/^Task total unavailable/}).waitFor()
    assert.equal(await picker.count(),0)
    assert.equal(await field.count(),0)
    assert.equal(await page.locator('details[data-path]').count(),0)
    await page.close()
    return
  }
  await page.locator('details[data-path="'+path+'"] summary').press('Enter')
  await field.waitFor()
  assert.equal(await page.evaluate(()=>CRM.taskPath(V,'t-0042')),path)
  const exportDraft=async title=>{
    await field.fill(title)
    await page.getByRole('button',{name:'Preview title'}).press('Enter')
    const [download]=await Promise.all([page.waitForEvent('download'),
      page.getByRole('button',{name:'Download draft JSON'}).press('Enter')])
    const json=text(await download.path())
    verifyProposal(json,snapshot,{path},title)
    return json
  }
  const choose=async (json,expected)=>{
    const before=await field.inputValue()
    await picker.focus()
    await picker.setInputFiles({name:'proposal.json',mimeType:'application/json',buffer:Buffer.from(json)})
    await page.waitForFunction(prefix=>document.querySelector('#comparison-result')?.textContent.startsWith(prefix),expected)
    const message=await page.locator('#comparison-result').innerText()
    if(expected.startsWith('Cannot')) assert.equal(message,expected)
    assert.equal(await picker.inputValue(),'')
    assert.equal(await field.inputValue(),before)
    assert.ok(await picker.evaluate(el=>el===document.activeElement))
    assert.equal(await page.evaluate(p=>RAWTEXT[p],path),snapshot.files[path])
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  return {page,field,exportDraft,choose}
}
try {
  for(const root of ['crm','board']){
    const {start,duplicate,moved,revised,path,destination,other}=await moveCases(root,local)
    const first=await open(start,path,other,390)
    const friday=await first.exportDraft('Confirm Friday')
    await first.page.close()
    assert.throws(()=>checkDownload(crm,start.id,moved,friday),/original path/)
    assert.throws(()=>checkDownload(crm,start.id,revised,friday),/original path/)
    const current=await open(revised,destination,other,390)
    const wednesday=await current.exportDraft('Confirm Wednesday')
    await current.page.close()
    for(const width of [320,390,760,1366]){
      await open(duplicate,path,other,width,true)
      const unchanged=await open(moved,destination,other,width)
      await unchanged.choose(friday,review)
      const monday=await unchanged.exportDraft('Confirm Monday')
      await unchanged.page.close()
      const fresh=await open(revised,destination,other,width)
      await fresh.field.fill('Keep  these spaces')
      await fresh.choose(friday,review)
      await fresh.choose(wednesday,matches)
      await fresh.choose(friday,review)
      await fresh.choose(monday,stale)
      await fresh.choose('not JSON',generic)
      await fresh.choose(wednesday,matches)
      assert.equal(await fresh.page.getByRole('button',{name:'Download draft JSON'}).count(),0)
      await fresh.page.close()
      console.log(root,width,baseline?'original refusal':'folder review','passed')
    }
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  rmSync(dir,{recursive:true,force:true})
}
