import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupHost,setupChild} from './setup.mjs'

const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const stress=args[0]==='--stress'
if(stress) args.shift()

// Decode synthetic screencast frames after navigation to avoid delaying the race.
async function capture(page){
  const session=await page.context().newCDPSession(page)
  const frames=[]
  session.on('Page.screencastFrame',({sessionId,data})=>{
    frames.push(data)
    session.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  })
  await session.send('Page.startScreencast',{format:'png',everyNthFrame:1})
  return async()=>{
    await page.waitForTimeout(100)
    await session.send('Page.stopScreencast')
    await session.detach()
    assert.ok(frames.length,'no frames sampled')
    return page.evaluate(async frames=>{
      const canvas=document.createElement('canvas')
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      let hits=0
      for(const data of frames){
        const img=new Image()
        img.src='data:image/png;base64,'+data
        await img.decode()
        canvas.width=img.width
        canvas.height=img.height
        ctx.drawImage(img,0,0)
        function coverage(y,r,g,b){
          const pixels=ctx.getImageData(0,y,img.width,1).data
          let n=0
          for(let i=0;i<pixels.length;i+=4)
            if(pixels[i]===r && pixels[i+1]===g && pixels[i+2]===b) n++
          return n/img.width
        }
        if(coverage(4,20,26,42)>.9 && coverage(100,13,17,32)>.9) hits++
      }
      return {hits,samples:frames.length}
    },frames)
  }
}
const overview='#nav [data-view=overview]'
const heading='#main h2.record-counts'
const path=i=>'work/'+i+'/t-0042.json'
const row=(frame,i)=>frame.locator('button[data-file-path="'+path(i)+'"]')
async function run(copy,width,height,mode){
  const after=mode==='after-reply'||mode==='boundary'
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const overlay=page.locator('#sg-host-preview')
  const active=el=>el.evaluate(n=>n===document.activeElement && document.hasFocus())
  const settle=()=>page.evaluate(()=>new Promise(end=>requestAnimationFrame(()=>requestAnimationFrame(()=>end()))))
  async function add(){
    const iframe=await page.evaluateHandle(()=>{
      const el=document.createElement('iframe')
      document.body.append(el)
      return el
    })
    const frame=await iframe.asElement().contentFrame()
    await iframe.evaluate((el,body)=>{el.srcdoc=body},html)
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    let source=setupChild()
    if(mode==='after-reply'){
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
    let host=setupHost('modal')
    if(stress){
      const marker='finish(document.hasFocus())'
      assert.equal(host.split(marker).length,2)
      if(mode==='boundary'){
        // Test-only same-origin hook. Leave inside the last host callback.
        host=host.replace(marker,`(frame.contentDocument.querySelector('#nav [data-view=overview]').click(),${marker})`)
      }else{
        // Stall only the host scheduling point, leaving the browser clock running.
        host=host.replace('frameId=requestAnimationFrame(', 'frameId=(()=>0)(')
        assert.ok(host.includes('frameId=(()=>0)('))
      }
    }
    await page.evaluate(host)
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
    const stop=await capture(page)
    await settle()
    if(mode==='before') await a.locator(overview).press('Enter')
    await finish(1,a,1)
    if(mode==='open'){
      assert.equal(await overlay.locator('pre').textContent(),'read 1')
      await page.waitForTimeout(320)
      await a.evaluate(s=>document.querySelector(s).click(),overview)
      await overlay.waitFor({state:'detached'})
    }
    await finish(0,a,2)
    const {samples,hits}=await stop()
    const count=await page.evaluate(()=>insertions)
    assert.equal(await overlay.count(),0)
    if(!after) assert.equal(count,Number(mode==='open'))
    else assert.ok(count===0 || count===1)
    if(mode==='open') assert.ok(hits>0,'open control missing')
    if(count===0) assert.equal(hits,0)
    assert.deepEqual(await a.evaluate(()=>results),[count?'shown':'stale','stale'])
    const target=mode==='stalled'?row(a,1):a.locator(heading)
    assert.ok(await active(target))
    assert.ok(await target.isVisible())
    assert.deepEqual(errors,[])
    console.log('OBS',copy,width,mode,count,hits,samples)
  }catch(err){
    console.error(copy,width,mode,errors,await page.evaluate(()=>[window.insertions,document.activeElement.tagName]))
    throw err
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const size of [[390,844],[320,568],[1366,780]]){
      for(const mode of stress?['stalled','boundary']:['before','after-reply','open'])
        await run(copy,...size,mode)
    }
  }
}finally{await browser.close()}
