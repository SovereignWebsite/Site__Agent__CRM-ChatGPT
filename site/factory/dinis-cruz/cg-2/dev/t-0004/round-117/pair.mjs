import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {copy} from './copies.mjs'
import * as crm from './dev/crm/model/crm.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const baseline=process.argv[2]==='before'
const titles=['Confirm Monday','Confirm Friday']
const errors=[]
const reference=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16).match(/.{4}/g).join('-')
async function open(root,width){
  const page=await browser.newPage({viewport:{width,height:width===320?568:844},acceptDownloads:true})
  page.setDefaultTimeout(4000)
  const url=pathToFileURL(root==='crm'?'practice.html':'board.html').href
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  // Hold time constant so a timestamp alone cannot distinguish the two exports.
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00Z'))
  await page.goto(url)
  const summary=page.locator('details[data-path="'+copy(root).path+'"] summary')
  const field=page.getByLabel('Proposed title')
  await summary.press('Enter')
  await field.waitFor()
  return {page,field,summary}
}
async function collect(root){
  const {page,field}=await open(root,320)
  const button=page.getByRole('button',{name:'Download draft JSON'})
  const pair=[]
  for(const title of titles){
    await field.fill(title)
    await page.getByRole('button',{name:'Preview title'}).press('Enter')
    const [file]=await Promise.all([page.waitForEvent('download'),button.press('Enter')])
    const bytes=readFileSync(await file.path())
    const draft=JSON.parse(bytes), source=copy(root)
    assert.equal(draft.baseText,source.files[source.path])
    const reopened=crm.readVault({...source.files,[source.path]:draft.text})
    assert.equal(reopened.tasks.find(t=>t.id==='t-0042').title,title)
    const ref=reference(bytes), name=file.suggestedFilename()
    if(!baseline){
      assert.equal(name,'t-0042.'+ref+'.draft.json')
      assert.ok((await button.innerText()).includes(ref))
    }
    pair.push({bytes,ref,name})
  }
  assert.notEqual(pair[0].ref,pair[1].ref)
  await page.close()
  return pair
}
async function check(root,width,pair){
  const {page,field,summary}=await open(root,width)
  const picker=page.getByLabel('Check a downloaded draft')
  const output=page.locator('#comparison-result')
  const edit='Another unsaved title'
  const {path,files}=copy(root)
  for(const revision of ['r2','r3']){
    if(revision==='r3'){
      for(let i=0;i<2;i++) await page.locator('.task-head button').press('Enter')
      await summary.press('Enter')
    }
    await field.fill(edit)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const messages=[]
    for(const i of [0,1,0]){
      const {bytes,ref}=pair[i]
      // Give both files an identical misleading name. Do not trust the filename.
      await picker.setInputFiles({name:'untrusted.draft.json',mimeType:'application/json',buffer:bytes})
      await page.waitForFunction(()=>/^The (original task matches|task changed)/.test(document.querySelector('#comparison-result').textContent))
      const message=await output.innerText()
      assert.ok(message.startsWith(revision==='r2'?'The original task matches':'The task changed'))
      for(const text of [...titles,'untrusted']) assert.ok(!message.includes(text))
      if(!baseline){
        assert.ok(message.includes(ref))
        assert.ok(!message.includes(pair[1-i].ref))
        assert.ok(await output.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight &&
          document.documentElement.scrollWidth<=innerWidth))
      }
      assert.equal(await field.inputValue(),edit)
      assert.equal(await page.evaluate(p=>RAWTEXT[p],path),files[path].replace('r2',revision))
      messages.push(message)
    }
    assert.equal(messages[0],messages[2])
    const names=new Set(pair.map(f=>f.name)).size
    const results=new Set(messages).size
    console.log(JSON.stringify({root,width,revision,names,results}))
    if(!baseline) assert.deepEqual([names,results],[2,2])
  }
  await page.close()
}
// Hold one real digest result until the user has moved on.
async function delayed(root,pair){
  const {page,field,summary}=await open(root,320)
  const downloads=[]
  page.on('download',file=>downloads.push(file.suggestedFilename()))
  const preview=page.getByRole('button',{name:'Preview title'})
  const download=page.getByRole('button',{name:'Download draft JSON'})
  const picker=page.getByLabel('Check a downloaded draft')
  const output=page.locator('#comparison-result')
  const choose=i=>picker.setInputFiles({name:'same.json',mimeType:'application/json',buffer:pair[i].bytes})
  const hold=()=>page.evaluate(()=>{
    const api=crypto.subtle, digest=api.digest.bind(api)
    delete window.finish
    api.digest=async (...args)=>{
      delete api.digest
      const result=await digest(...args)
      return new Promise(resolve=>{window.finish=()=>resolve(result)})
    }
  })
  const waiting=()=>page.waitForFunction(()=>typeof window.finish==='function')
  const release=()=>page.evaluate(async()=>{
    window.finish()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  await hold()
  await field.fill(titles[0])
  await preview.press('Enter')
  await waiting()
  await download.press('Enter')
  await field.fill(titles[1])
  await preview.press('Enter')
  await page.waitForFunction(ref=>document.querySelector('.title-trial').innerText.includes(ref),pair[1].ref)
  await release()
  assert.ok((await download.innerText()).includes(pair[1].ref))
  await hold()
  await choose(0)
  await waiting()
  await choose(1)
  await page.waitForFunction(ref=>document.querySelector('#comparison-result').textContent.includes(ref),pair[1].ref)
  await release()
  assert.ok((await output.innerText()).includes(pair[1].ref))
  await hold()
  await choose(0)
  await waiting()
  await page.locator('.task-head button').press('Enter')
  await summary.press('Enter')
  await field.waitFor()
  await release()
  assert.equal(await output.textContent(),'')
  assert.equal(await download.count(),0)
  assert.deepEqual(downloads,[])
  await page.close()
}
try {
  for(const root of ['crm','board']){
    const pair=await collect(root)
    if(!baseline) await delayed(root,pair)
    for(const width of [320,390,760,1366]) await check(root,width,pair)
  }
  assert.deepEqual(errors,[])
} finally {await browser.close()}
