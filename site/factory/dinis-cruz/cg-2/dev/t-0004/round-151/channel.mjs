import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupChild,setupHost} from './setup.mjs'

const channel=process.env.CHANNEL==='1'
const args=process.argv.slice(2)
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,width,height,mode){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  try{
    await page.setContent('<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style><iframe sandbox="allow-scripts allow-forms"></iframe>')
    const frame=page.frames()[1]
    await page.locator('iframe').evaluate((el,html)=>{el.srcdoc=html},html)
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    assert.equal(await frame.evaluate(()=>self.origin),'null')
    assert.ok(await page.locator('iframe').evaluate(el=>el.contentDocument===null))
    let source=setupChild()
    if(mode!=='stay'){
      const point=channel?'port.postMessage(!!pending)':'port.postMessage(current())'
      assert.equal(source.split(point).length,2)
      // Child initiates the move right after posting its final response.
      source=source.replace(point,point+';queueMicrotask(()=>document.querySelector("#nav [data-view=overview]").click())')
    }
    await frame.evaluate(source)
    await page.evaluate(drop=>{
      window.opened=[]
      window.left=0
      window.addEventListener('message',e=>{
        if(e.data?.previewLeft && e.source===document.querySelector('iframe').contentWindow){
          left++
          if(drop) e.stopImmediatePropagation()
        }
      })
      new MutationObserver(changes=>{
        for(const change of changes) for(const el of change.addedNodes)
          if(el.id==='sg-host-preview') opened.push(el.querySelector('pre')?.textContent)
      }).observe(document.body,{childList:true})
    },mode==='lost')
    await page.evaluate(setupHost('modal'))
    const row=i=>frame.locator('button[data-file-path="work/'+i+'/t-0042.json"]')
    await row(0).press('Enter')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>reads.length===2)
    const finish=async i=>{
      await page.evaluate(i=>reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
      await page.waitForFunction(i=>replies.length===2-i,i)
    }
    await finish(1)
    const overlay=page.locator('#sg-host-preview')
    const target=mode==='stay'?row(1):frame.locator('h2.record-counts')
    if(mode!=='stay') await target.waitFor()
    const repro=mode==='lost' && !channel
    const shown=repro || mode==='stay'
    if(shown){
      assert.equal(await overlay.locator('pre').textContent(),'read 1')
      await page.keyboard.press('Escape')
    }
    await overlay.waitFor({state:'detached'})
    await finish(0)
    await page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(()=>end()))))
    assert.deepEqual(await page.evaluate(()=>opened),shown?['read 1']:[])
    assert.equal(await page.evaluate(()=>left),Number(mode!=='stay'))
    assert.deepEqual(await page.evaluate(()=>replies.map(r=>!!r.result?.superseded)),[!shown,true])
    assert.ok(await target.evaluate(n=>n===document.activeElement && document.hasFocus()))
    assert.deepEqual(errors,[])
    console.log(repro?'REPRO':'PASS',copy,width,mode,Number(shown))
  }catch(e){console.error(copy,width,mode,errors,await page.evaluate(()=>window.opened));throw e}
  finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const size of [[390,844],[320,568],[1366,780]])
      for(const mode of ['lost','normal','stay']) await run(copy,...size,mode)
  }
}finally{await browser.close()}
