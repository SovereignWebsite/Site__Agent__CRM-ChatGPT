// Keyboard tests use a single listener for each whole rapid sequence.
// Cancellation controls use separate pages without chooser interception.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const baseline=process.argv.includes('--baseline')
const views=[[320,568],[390,844],[760,390],[1366,780]]
const roots=['crm','board']
const errors=[], files={}
const title='Keep  both spaces'
const match='The original task matches.'
const folder='Cannot compare. This file names a different task folder.'
const refused='Cannot compare. Choose an unchanged practice download'
const cancelled='No file selected. Choose a draft to compare.'
const file=buffer=>({name:'proposal.json',mimeType:'application/json',buffer})
let selected=0, cancellations=0

async function open(root,width,height,observe=false){
  const page=await browser.newPage({viewport:{width,height},offline:true,acceptDownloads:true,
    isMobile:width<1000,hasTouch:width<1000})
  page.setDefaultTimeout(5000)
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL('split/'+(root==='crm'?'practice':'board')+'.html').href
  page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
  let count=0
  if(observe) page.on('filechooser',()=>{count++})
  await page.goto(url)
  const path=root+'/tasks/t-0042.json'
  await page.locator('details[data-path="'+path+'"] summary').press('Enter')
  const field=page.getByLabel('Proposed title')
  const picker=page.getByLabel('Check a downloaded draft')
  const notice=page.locator('#comparison-result')
  await field.fill(title)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  assert.ok(await picker.evaluate(el=>document.activeElement===el))
  const original=await page.evaluate(path=>RAWTEXT[path],path)
  async function verify(prefix){
    await page.waitForFunction(p=>document.querySelector('#comparison-result').textContent.startsWith(p),prefix)
    assert.equal(await field.inputValue(),title)
    assert.equal(await picker.inputValue(),'')
    assert.equal(await page.evaluate(path=>RAWTEXT[path],path),original)
    assert.ok(await picker.evaluate(el=>document.activeElement===el))
    assert.ok(await notice.evaluate(el=>{
      const nav=document.querySelector('#nav').getBoundingClientRect().bottom
      const box=document.querySelector('.title-trial input[type=file]').getBoundingClientRect()
      return box.top>=nav && el.getBoundingClientRect().bottom<=innerHeight &&
        document.documentElement.scrollWidth<=innerWidth
    }),root+' '+width+' '+prefix)
  }
  return {page,picker,field,notice,verify,count:()=>count}
}

async function collect(root){
  const {page,field}=await open(root,390,844)
  await field.fill('Confirm Friday')
  await page.getByRole('button',{name:'Preview title'}).press('Enter')
  const [download]=await Promise.all([page.waitForEvent('download'),
    page.getByRole('button',{name:'Download draft JSON'}).press('Enter')])
  files[root]=readFileSync(await download.path())
  assert.equal(JSON.parse(files[root]).path,root+'/tasks/t-0042.json')
  await page.close()
}

async function rapid(root,w,h,key){
  const {page,verify,count}=await open(root,w,h,true)
  const other=files[root==='crm'?'board':'crm']
  const sequence=[[other,folder],[Buffer.from('{'),refused],[files[root],match],[other,folder]]
  for(let i=0;i<3;i++) for(const [buffer,expected] of sequence){
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.keyboard.press(key)])
    await chooser.setFiles(file(buffer))
    await verify(expected)
    selected++
  }
  assert.equal(count(),12)
  await page.close()
}

async function cancel(root,w,h){
  const {page,picker,notice,verify}=await open(root,w,h)
  await picker.evaluate(el=>{
    window.cancelCount=0
    el.addEventListener('cancel',event=>{if(event.isTrusted) window.cancelCount++})
  })
  const choose=async()=>picker.setInputFiles(file(files[root]))
  async function dismiss(n){
    // In headless Chromium an unhandled file input activation emits cancel.
    await page.keyboard.press('Enter')
    await page.waitForFunction(n=>window.cancelCount===n,n)
    cancellations++
  }
  await choose()
  await verify(match)
  await dismiss(1)
  await verify(baseline?match:cancelled)
  await page.evaluate(()=>{
    const read=File.prototype.arrayBuffer
    File.prototype.arrayBuffer=function(){
      File.prototype.arrayBuffer=read
      return new Promise(resolve=>{window.release=async()=>resolve(await read.call(this))})
    }
  })
  await choose()
  await page.waitForFunction(()=>typeof window.release==='function')
  assert.equal(await notice.textContent(),'Checking the selected file…')
  await dismiss(2)
  if(!baseline) await verify(cancelled)
  await page.evaluate(async()=>{
    await window.release()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  await verify(baseline?match:cancelled)
  if(!baseline){
    assert.equal(await notice.textContent(),cancelled)
    await choose()
    await verify(match)
    await picker.setInputFiles([])
    await verify(cancelled)
    await choose()
    await verify(match)
  }
  await page.close()
}

try{
  for(const root of roots) await collect(root)
  for(const root of roots) for(const [w,h] of views){
    await cancel(root,w,h)
    if(!baseline) for(const key of ['Enter','Space']) await rapid(root,w,h,key)
    console.log(root,w,h,baseline?'old result remained or reappeared':'cancel and rapid retry passed')
  }
  assert.deepEqual(errors,[])
  assert.equal(cancellations,16)
  assert.equal(selected,baseline?0:192)
  console.log({selected,cancellations})
}finally{await browser.close()}
