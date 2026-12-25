// Offline Chromium replay only. All fixtures and downloads are synthetic.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const title='Confirm  two dates — café'
const files={}
const errors=[]
const pageFor=async(root,width)=>{
  const page=await browser.newPage({viewport:{width,height:width===320?568:844},acceptDownloads:true})
  page.setDefaultTimeout(4000)
  const url=pathToFileURL(root==='crm'?'practice.html':'board.html').href
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
    if(r.request().url()===url) return r.continue()
    errors.push('Unexpected request')
    return r.abort()
  })
  await page.goto(url)
  const summary=page.locator('details[data-path="'+copy(root).path+'"] summary')
  const field=page.getByLabel('Proposed title')
  const open=async()=>{
    await summary.press('Enter')
    await field.waitFor()
  }
  await open()
  return {page,summary,field,open}
}
async function collect(root){
  const {page,field}=await pageFor(root,320)
  await field.fill(title)
  await page.getByRole('button',{name:'Preview title'}).press('Enter')
  const [file]=await Promise.all([page.waitForEvent('download'),
    page.getByRole('button',{name:'Download draft JSON'}).press('Enter')])
  files[root]=readFileSync(await file.path())
  await page.close()
}
async function run(root,width){
  const {page,summary,field,open}=await pageFor(root,width)
  const {path}=copy(root)
  const bytes=files[root], draft=JSON.parse(bytes)
  const picker=page.getByLabel('Check a downloaded draft')
  const output=page.locator('#comparison-result')
  const refresh=()=>page.locator('.task-head button').press('Enter')
  const file=buffer=>({name:'synthetic.json',mimeType:'application/json',buffer})
  const wait=async prefix=>{
    await page.waitForFunction(s=>document.querySelector('#comparison-result')?.textContent.startsWith(s),prefix)
    assert.equal(await picker.inputValue(),'')
  }
  const choose=async (buffer,prefix)=>{
    await picker.setInputFiles(file(buffer))
    await wait(prefix)
  }
  const delay=async()=>{
    await page.evaluate(()=>{
      const read=File.prototype.arrayBuffer
      File.prototype.arrayBuffer=function(){
        File.prototype.arrayBuffer=read
        return new Promise(resolve=>{window.releaseRead=async()=>resolve(await read.call(this))})
      }
    })
    await choose(bytes,'Checking')
  }
  const release=()=>page.evaluate(async()=>{
    await window.releaseRead()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  await field.fill('Unrelated unsaved title')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  assert.ok(await picker.evaluate(e=>e===document.activeElement))
  const [dialog]=await Promise.all([page.waitForEvent('filechooser'),picker.press(root==='crm'?'Enter':'Space')])
  await dialog.setFiles(file(bytes))
  await wait('The original task matches')
  assert.ok(await picker.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
      r.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
  }))
  assert.ok(await output.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  assert.equal(await field.inputValue(),'Unrelated unsaved title')
  assert.equal(await page.evaluate(p=>RAWTEXT[p],path),draft.baseText)
  assert.equal(await page.getByRole('button',{name:'Download draft JSON'}).count(),0)
  const wrong=files[root==='crm'?'board':'crm']
  const bad=Buffer.from(JSON.stringify({...draft,text:draft.text.replace('Select two','Discard two')},null,2)+'\n')
  assert.notDeepEqual(bad,bytes)
  await choose(bad,'Cannot compare')
  await choose(Buffer.from([255]),'Cannot compare')
  await delay()
  await choose(wrong,'Cannot compare')
  await release()
  assert.match(await output.innerText(),/^Cannot compare/)
  await delay()
  // Only this test double supplies the proposed bytes on a separate read.
  await page.evaluate(({path,text})=>{
    const vfs=window.sg.vfs, read=vfs.readText.bind(vfs)
    vfs.readText=async p=>{
      if(p!==path) return read(p)
      vfs.readText=read
      return text
    }
  },draft)
  await refresh()
  await open()
  await release()
  assert.equal(await output.textContent(),'')
  assert.equal(await field.inputValue(),'')
  await choose(bytes,'This copy matches')
  await refresh()
  await open()
  assert.equal(await output.textContent(),'')
  await choose(bytes,'The task changed')
  assert.equal(await page.evaluate(p=>RAWTEXT[p],path),draft.baseText.replace('r2','r3'))
  for(const step of ['one failed','both failed','recovered','empty','restored']){
    await refresh()
    if(step==='recovered'||step==='restored'){
      await open()
      await choose(bytes,'The original task matches')
    } else {
      await page.locator('#task-status').filter({hasText:step==='empty'?/^0 open/:/^Task total unavailable/}).waitFor()
      assert.equal(await picker.count(),0)
    }
  }
  await delay()
  await page.evaluate(p=>{RAWTEXT[p]=RAWTEXT[p].replace('r2','r3')},path)
  await release()
  await summary.filter({hasText:'Review unavailable'}).waitFor()
  assert.equal(await picker.count(),0)
  await page.close()
  console.log(root,width,'passed: fresh, matching, revised, wrong folder, edited, unreadable, retries and three delayed reads')
}
try {
  for(const root of ['crm','board']) await collect(root)
  for(const root of ['crm','board']) for(const width of [320,390,760,1366]) await run(root,width)
  assert.deepEqual(errors,[])
} finally {await browser.close()}
