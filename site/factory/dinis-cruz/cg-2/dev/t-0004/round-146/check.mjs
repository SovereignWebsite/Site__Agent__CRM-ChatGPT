import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupHost,setupChild} from './setup.mjs'

const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const prior=args[0]==='--previous'
const after=args[0]==='--after-reply'
if(prior||after) args.shift()
const overview='#nav [data-view=overview]'
const heading='#main h2.record-counts'
const path=i=>'work/'+i+'/t-0042.json'
const row=(frame,i)=>frame.locator('button[data-file-path="'+path(i)+'"]')
async function run(copy,width,height,mode){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const overlay=page.locator('#sg-host-preview')
  const active=el=>el.evaluate(n=>n===document.activeElement && document.hasFocus())
  const settle=()=>page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(()=>end()))))
  async function add(late=false){
    const iframe=await page.evaluateHandle(late=>{
      const el=document.createElement('iframe')
      document.body.append(el)
      if(late) window.registerPreviewFrame(el)
      return el
    },late)
    const frame=await iframe.asElement().contentFrame()
    await iframe.evaluate((el,body)=>{el.srcdoc=body},html)
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    let source=setupChild()
    if(after){
      // Deliberately change view immediately after the final response.
      const point='port.postMessage(current())'
      assert.equal(source.split(point).length,2)
      source=source.replace(point,point+';document.querySelector("#nav [data-view=overview]").click()')
    }
    await frame.evaluate(source)
    await frame.evaluate(()=>{
      const preview=sg.ui.preview
      window.results=[]
      sg.ui.preview=async path=>{
        const r=await preview(path)
        results.push(r.superseded?'stale':'shown')
        return r
      }
    })
    return frame
  }
  async function finish(i,frame,n){
    await page.evaluate(i=>window.reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
    await frame.waitForFunction(n=>window.results.length===n,n)
    await settle()
  }
  try{
    await page.setContent('<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style>')
    const a=await add()
    const other=mode==='handoff'?await add():null
    await page.evaluate(setupHost('modal'))
    await page.evaluate(()=>{
      window.insertions=0
      new MutationObserver(changes=>{
        for(const change of changes) for(const node of change.addedNodes)
          if(node.id==='sg-host-preview') window.insertions++
      }).observe(document.body,{childList:true})
    })
    await row(a,0).press('Enter')
    await page.keyboard.press('Tab')
    assert.ok(await active(row(a,1)))
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>reads.length===2)
    if(mode==='before') await a.locator(overview).press('Enter')
    if(mode==='dispatch') await a.evaluate(selector=>{
      window.addEventListener('message',event=>{
        if(event.source===parent && event.data?.checkVisit) document.querySelector(selector).click()
      })
    },overview)
    if(mode==='tab') await page.keyboard.press('Tab')
    const b=mode.startsWith('late-')?await add(true):null
    if(b){
      await row(b,1).press('Enter')
      await page.waitForFunction(()=>reads.length===3)
      if(mode==='late-owner'){
        await finish(2,b,1)
        assert.equal(await overlay.locator('pre').textContent(),'read 2')
        // Retiring the background app must leave the foreground dialog alone.
        await a.evaluate(s=>document.querySelector(s).click(),overview)
        await settle()
        assert.equal(await overlay.locator('pre').textContent(),'read 2')
        await page.keyboard.press('Escape')
        await overlay.waitFor({state:'detached'})
        await settle()
        assert.ok(await active(row(b,1)))
      }else{
        await b.locator(overview).press('Enter')
        await finish(2,b,1)
        assert.deepEqual(await b.evaluate(()=>results),['stale'])
      }
    }
    await finish(1,a,1)
    if(mode==='tab'){
      await page.keyboard.press('Escape')
      await overlay.waitFor({state:'detached'})
    }
    if(mode==='open'||mode==='handoff'){
      assert.equal(await overlay.locator('pre').textContent(),'read 1')
      if(mode==='handoff'){
        // Move focus to the other app before the originating app handles its notice.
        await a.evaluate(()=>{
          window.addEventListener('message',e=>{
            if(e.source===parent && e.data?.previewRetired){
              parent.document.querySelectorAll('iframe')[1].contentDocument.querySelector('#file-filter').focus()
              window.transferred=true
            }
          },true)
        })
      }
      await a.evaluate(s=>document.querySelector(s).click(),overview)
      await overlay.waitFor({state:'detached'})
      if(mode==='handoff') await a.waitForFunction(()=>window.transferred)
    }
    await finish(0,a,2)
    assert.equal(await overlay.count(),0)
    const shown=['open','handoff','tab'].includes(mode) || (prior && mode==='dispatch')
    const count=await page.evaluate(()=>insertions)
    if(after) assert.ok(count===0 || count===1)
    else assert.equal(count,Number(shown || mode==='late-owner'))
    assert.deepEqual(await a.evaluate(()=>results),[shown || after && count?'shown':'stale','stale'])
    if(mode==='tab') assert.ok(await active(row(a,10)))
    else if(b) assert.ok(await active(mode==='late-owner'?row(b,1):b.locator(heading)))
    else if(mode==='handoff') assert.ok(await active(other.locator('#file-filter')))
    else assert.equal(await active(a.locator(heading)),!(prior && ['dispatch','open'].includes(mode)))
    assert.deepEqual(errors,[])
    console.log(prior?'BASE':'PASS',copy,width,mode,count)
  }catch(err){
    console.error(copy,width,mode,errors,await page.evaluate(()=>[window.insertions,document.activeElement.tagName]))
    throw err
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const size of [[390,844],[320,568],[1366,780]]){
      for(const mode of after?['after-reply']:prior?['before','dispatch','tab','open']:['before','dispatch','tab','open','handoff','late-owner','late-leave'])
        await run(copy,...size,mode)
    }
  }
}finally{await browser.close()}
