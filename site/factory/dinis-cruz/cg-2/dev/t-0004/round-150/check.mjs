import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupChild,setupHost} from './setup.mjs'

const prior=process.env.PRIOR_OWNER==='1'
const args=process.argv.slice(2)
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const row=i=>'button[data-file-path="work/'+i+'/t-0042.json"]'
const active=locator=>locator.evaluate(n=>n===document.activeElement && document.hasFocus())
async function run(copy,width,height,mode){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height}})
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const overlay=page.locator('#sg-host-preview')
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  async function add(){
    const handle=await page.evaluateHandle(()=>{
      const el=document.createElement('iframe')
      document.body.append(el)
      return el
    })
    const frame=await handle.asElement().contentFrame()
    await handle.evaluate((el,body)=>{el.srcdoc=body},html)
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    await frame.evaluate(setupChild())
    return frame
  }
  async function finish(i,count){
    await page.evaluate(i=>reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
    await page.waitForFunction(n=>replies.length===n,count)
    await settle()
  }
  async function close(i){
    assert.equal(await overlay.locator('pre').textContent(),'read '+i)
    const button=overlay.getByRole('button',{name:'Close preview'})
    const box=await button.boundingBox()
    await button.tap()
    await overlay.waitFor({state:'detached'})
    await settle()
    return [box.width,box.height].map(Math.round).join('x')
  }
  try{
    await page.setContent('<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style>')
    const a=await add(), b=await add()
    // Same-origin test hooks only. Both apps request the same path.
    await page.evaluate(({mode,selector})=>{
      const [first,second]=document.querySelectorAll('iframe')
      window.opened=[]
      new MutationObserver(changes=>{
        for(const change of changes) for(const el of change.addedNodes)
          if(el.id==='sg-host-preview') opened.push(el.querySelector('pre')?.textContent)
      }).observe(document.body,{childList:true})
      window.addEventListener('message',e=>{
        if(mode==='lost' && e.source===first.contentWindow && e.data?.previewLeft){
          window.dropped=true
          e.stopImmediatePropagation()
        }
      })
      window.transfer=()=>{
        if(window.transferred) return
        window.transferred=true
        if(mode==='stay'||mode==='depart') return
        if(mode==='lost') first.contentDocument.querySelector('#nav [data-view=overview]').click()
        const dest=second.contentDocument.querySelector(mode==='second'?selector:'#file-filter')
        dest.focus()
        window.switched=document.activeElement===second && dest===second.contentDocument.activeElement
        if(mode==='second') dest.click()
      }
    },{mode,selector:row(1)})
    let host=setupHost('modal')
    const point='finish(document.hasFocus())'
    assert.equal(host.split(point).length,2)
    // Queue the focus transfer before resolving the promise. The callback
    // runs after the synchronous checks and before the awaiting continuation.
    host=host.replace(point,mode==='early'?'(window.transfer(),'+point+')':
      '(queueMicrotask(window.transfer),'+point+')')
    await page.evaluate(host)
    await a.locator(row(0)).press('Enter')
    await page.keyboard.press('Tab')
    assert.ok(await active(a.locator(row(1))))
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>reads.length===2)
    await finish(1,1)
    if(mode==='lost'){
      await page.waitForFunction(()=>window.dropped)
      await a.locator('h2.record-counts').waitFor()
    }
    if(!['stay','depart'].includes(mode)) assert.ok(await page.evaluate(()=>window.switched))
    const wrong=prior && !['early','stay','depart'].includes(mode)
    const shown=wrong || mode==='stay' || mode==='depart'
    const first=await page.evaluate(()=>opened)
    assert.deepEqual(first,shown?['read 1']:[])
    if(mode==='depart'){
      await a.evaluate(()=>document.querySelector('#nav [data-view=overview]').click())
      await overlay.waitFor({state:'detached'})
      await settle()
      assert.ok(await active(a.locator('h2.record-counts')))
    }else if(shown) await close(1)
    if(mode==='stay') assert.ok(await active(a.locator(row(1))))
    else if(!wrong && mode!=='depart') assert.ok(await active(b.locator(mode==='second'?row(1):'#file-filter')))
    // Bring the second app into view before the fresh keyboard activation.
    // The second case already activated its row in the forced transfer.
    await b.locator(row(1)).scrollIntoViewIfNeeded()
    await b.locator(row(1)).focus()
    await settle()
    assert.ok(await active(b.locator(row(1))))
    if(mode!=='second') await page.keyboard.press('Enter')
    await page.waitForFunction(()=>reads.length===3)
    await finish(0,2)
    assert.equal(await overlay.count(),0)
    const parentIndex=await page.evaluate(()=>[...document.querySelectorAll('iframe')].indexOf(document.activeElement))
    assert.ok(await active(b.locator(row(1))))
    await finish(2,3)
    if(prior && !await overlay.count()){
      assert.equal(parentIndex,0)
      assert.ok(await page.evaluate(()=>replies[2].result.superseded))
      assert.deepEqual(errors,[])
      console.log('REPRO',copy,width,mode,Number(shown),'rejected')
      return
    }
    assert.equal(parentIndex,1)
    assert.equal(await overlay.count(),1)
    const size=await close(2)
    assert.ok(await active(b.locator(row(1))))
    assert.deepEqual(await page.evaluate(()=>opened),[...first,'read 2'])
    assert.deepEqual(await page.evaluate(()=>reads.map(r=>r.path)),['work/0/t-0042.json','work/1/t-0042.json','work/1/t-0042.json'])
    assert.deepEqual(errors,[])
    console.log(wrong?'REPRO':'PASS',copy,width,mode,Number(shown),size)
  }catch(e){console.error(copy,width,mode,errors,await page.evaluate(()=>window.opened));throw e}
  finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const [w,h] of [[390,844],[320,568],[1366,780]])
      for(const mode of ['early','late','lost','second','stay','depart']) await run(copy,w,h,mode)
  }
}finally{await browser.close()}
