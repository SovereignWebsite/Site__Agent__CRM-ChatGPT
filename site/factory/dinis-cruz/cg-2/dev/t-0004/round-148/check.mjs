import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupHost,setupChild} from './setup.mjs'

const prior=process.env.ESCAPE_BASELINE==='1'
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const path=i=>'work/'+i+'/t-0042.json'
const modes=['escape','open','tab','back','filter','handled','repeat','retry','error','leave','silent']
async function run(copy,width,height,mode){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const overlay=page.locator('#sg-host-preview')
  const key=k=>page.keyboard.press(k)
  const active=el=>el.evaluate(n=>n===document.activeElement && document.hasFocus())
  const settle=()=>page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(()=>end()))))
  try{
    await page.setContent('<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style><iframe></iframe>')
    const frame=page.frames()[1]
    await page.locator('iframe').evaluate((el,text)=>{el.srcdoc=text},html)
    const filter=frame.locator('#file-filter')
    const row=i=>frame.locator('button[data-file-path="'+path(i)+'"]')
    const status=()=>frame.locator('#file-preview-status').textContent()
    await frame.locator('#nav [data-view=files]').press('Enter')
    await filter.fill('work/')
    await frame.evaluate(setupChild())
    await frame.evaluate(()=>{
      const preview=sg.ui.preview
      window.results=[]
      sg.ui.preview=async path=>{
        try{
          const r=await preview(path)
          results.push(r.superseded?'stale':'shown')
          return r
        }catch(e){ results.push('failed');throw e }
      }
      window.keys=[]
      window.addEventListener('keydown',e=>{ if(e.key==='Escape') keys.push(e.defaultPrevented) })
    })
    if(mode==='silent') await page.evaluate(()=>{
      window.addEventListener('message',e=>{
        if(e.data?.previewLeft){
          e.stopImmediatePropagation()
          window.missed=true
        }
      })
    })
    await page.evaluate(setupHost('modal'))
    await page.evaluate(()=>{
      window.insertions=0
      new MutationObserver(changes=>{
        for(const change of changes) for(const node of change.addedNodes)
          if(node.id==='sg-host-preview') window.insertions++
      }).observe(document.body,{childList:true})
    })
    let answered=0
    async function finish(i,fail=false){
      await page.evaluate(([i,fail])=>{
        if(fail) reads[i].reject(new Error('synthetic failure'))
        else reads[i].resolve(new TextEncoder().encode('read '+i).buffer)
      },[i,fail])
      await page.waitForFunction(n=>replies.length===n,++answered)
      await settle()
    }
    async function close(i,target){
      assert.equal(await overlay.locator('pre').textContent(),'read '+i)
      await key('Escape')
      await overlay.waitFor({state:'detached'})
      await settle()
      assert.ok(await active(target))
    }
    await row(0).press('Enter')
    await key('Tab')
    assert.ok(await active(row(1)))
    await key('Enter')
    await page.waitForFunction(()=>reads.length===2)
    assert.deepEqual(await page.evaluate(()=>reads.map(r=>r.path)),[path(0),path(1)])
    const hint='Loading preview. Press Escape to dismiss.'
    if(!prior) assert.equal(await status(),hint)
    let target=row(1)
    if(mode==='tab'||mode==='back'){
      await key('Tab')
      target=row(10)
      assert.ok(await active(target))
      assert.equal(await status(),'Loading preview.')
      if(mode==='back'){
        await key('Shift+Tab')
        target=row(1)
        assert.ok(await active(target))
        assert.equal(await status(),hint)
      }
    }
    if(mode==='handled') await frame.evaluate(()=>{
      document.addEventListener('keydown',e=>e.preventDefault(),{once:true})
    })
    if(mode==='filter'){
      target=filter
      await filter.focus()
      assert.equal(await filter.inputValue(),'work/')
    }
    if(mode==='leave'){
      target=frame.locator('#main h2.record-counts')
      await frame.locator('#nav [data-view=overview]').press('Enter')
    }else if(mode==='repeat'){
      await row(1).dispatchEvent('keydown',{key:'Escape',repeat:true,cancelable:true})
    }else if(mode!=='open') await key('Escape')

    const cancelled=!prior && ['escape','back','filter','retry','error','leave','silent'].includes(mode)
    if(mode==='filter') assert.equal(await filter.inputValue(),'')
    if(!['leave','open'].includes(mode)){
      const handled=['escape','back','retry','error','handled','silent'].includes(mode) && !prior
      assert.deepEqual(await frame.evaluate(()=>keys),[handled])
    }
    if(cancelled){
      // Neither read has replied yet. Local dismissal must not need a host response.
      await frame.waitForFunction(()=>results.length===2)
      assert.deepEqual(await frame.evaluate(()=>results),['stale','stale'])
      assert.equal(await page.evaluate(()=>replies.length),0)
      assert.ok(await active(target))
      assert.equal(await status(),['leave','filter'].includes(mode)?'':'Preview dismissed.')
    }
    if(mode==='silent'){
      await page.waitForFunction(()=>window.missed)
      await key('Tab')
      assert.equal(await status(),'')
      await key('Shift+Tab')
      assert.ok(await active(target))
    }
    async function retry(){
      await row(1).press('Enter')
      await page.waitForFunction(()=>reads.length===3)
      if(!prior) assert.equal(await status(),hint)
    }
    if(mode==='retry') await retry()
    await finish(1,mode==='error')
    if(!cancelled) await close(1,target)
    await finish(0,mode==='error')
    assert.equal(await page.evaluate(()=>insertions),Number(!cancelled))
    assert.equal(await overlay.count(),0)
    assert.ok(await active(target))
    assert.equal(await frame.locator('[id^="preview-warning-"]').count(),0)
    assert.deepEqual(await frame.evaluate(()=>results),[cancelled?'stale':'shown','stale'])
    if(mode==='retry') assert.equal(await status(),hint)
    if(!['leave','filter'].includes(mode)){
      if(mode!=='retry') await retry()
      await finish(2)
      await close(2,row(1))
      if(!prior) assert.equal(await status(),'')
      assert.equal(await page.evaluate(()=>insertions),1+Number(!cancelled))
    }
    assert.deepEqual(errors,[])
    console.log(prior?'BASE':'PASS',copy,width,mode,cancelled?'dismissed':'shown')
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const [width,height] of [[390,844],[320,568],[1366,780]])
      for(const mode of prior?modes.slice(0,2):modes) await run(copy,width,height,mode)
  }
}finally{await browser.close()}
