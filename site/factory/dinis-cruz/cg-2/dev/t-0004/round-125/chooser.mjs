// Compare Playwright listener lifetimes. Timing-dependent diagnostics only.
// This is headless Chromium, not a native phone file picker.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
console.log('Chromium',browser.version(),'Playwright',createRequire(import.meta.url)('playwright/package.json').version)
const keeper=()=>{}
async function run(viewer,key,held){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true,offline:true})
  page.setDefaultTimeout(4000)
  if(held) page.on('filechooser',keeper)
  if(viewer){
    await page.goto(pathToFileURL('split/practice.html').href)
    await page.locator('details[data-path="crm/tasks/t-0042.json"] summary').press('Enter')
    await page.getByLabel('Proposed title').fill('Unsaved  title')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
  } else {
    await page.setContent('<input type="file" accept=".json,application/json">')
    await page.keyboard.press('Tab')
  }
  const input=page.locator('input[type=file]')
  await input.evaluate(el=>{
    if(el!==document.activeElement) throw Error('Missing keyboard focus')
    window.events={keydown:0,click:0,change:0,cancel:0,blur:0}
    for(const type of Object.keys(events)) el.addEventListener(type,e=>{
      if(type==='change' || e.isTrusted) events[type]++
    })
    if(!document.querySelector('#comparison-result')) el.onchange=()=>{el.value=''}
  })
  let misses=0
  for(let i=0;i<40;i++){
    const opened=page.waitForEvent('filechooser',{timeout:1000}).catch(e=>{
      if(e.name==='TimeoutError') return null
      throw e
    })
    await page.keyboard.press(key)
    const chooser=await opened
    if(!chooser){misses++;continue}
    await chooser.setFiles({name:'proposal.json',mimeType:'application/json',buffer:Buffer.from('{}')})
    if(viewer) await page.waitForFunction(()=>document.querySelector('#comparison-result').textContent.startsWith('Cannot compare'))
    else await page.waitForFunction(()=>document.querySelector('input').value==='')
  }
  const events=await input.evaluate(el=>({...window.events,focused:el===document.activeElement}))
  console.log(JSON.stringify({surface:viewer?'viewer':'plain',key,held,attempts:40,misses,...events}))
  await page.close()
}
try{
  for(const key of ['Enter','Space']) for(const held of [false,true])
    for(const viewer of [false,true]) await run(viewer,key,held)
}finally{await browser.close()}
