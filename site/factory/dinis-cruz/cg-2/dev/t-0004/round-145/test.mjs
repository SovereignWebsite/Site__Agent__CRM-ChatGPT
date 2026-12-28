import assert from 'node:assert/strict'
import {inputs,verified,chromium,hostSource,childSource} from './fixture.mjs'
import {setupHost,setupChild} from './setup.mjs'

const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const oneWay=args[0]==='--one-way'
const silent=args[0]==='--silent'
if(oneWay || silent) args.shift()
async function run(copy,width,height,prior,test){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const tick=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const multi=test.startsWith('two-')
  const path=i=>'work/'+i+'/t-0042.json'
  const row=(f,i)=>f.locator('button[data-file-path="'+path(i)+'"]')
  const overview='#nav [data-view=overview]'
  const files='#nav [data-view=files]'
  const filter='#file-filter'
  const heading='#main h2.record-counts'
  const overlay=page.locator('#sg-host-preview')
  const key=k=>page.keyboard.press(k)
  try{
    await page.setContent('<style>body{margin:0}iframe{width:100%;height:100vh;display:block;border:0}</style>'+
      '<iframe></iframe>'.repeat(multi?2:1))
    const frames=page.frames().slice(1)
    for(const frame of frames){
      await frame.frameElement().then(handle=>handle.evaluate((el,html)=>{el.srcdoc=html},html))
      await frame.locator(files).press('Enter')
      await frame.locator(filter).fill('work/')
      if(silent) await frame.evaluate(()=>{
        window.addEventListener('message',event=>{
          if(event.data?.checkVisit){
            event.stopImmediatePropagation()
            window.missed=true
          }
        })
      })
      await frame.evaluate(prior?childSource:setupChild())
      await frame.evaluate(()=>{
        const preview=window.sg.ui.preview
        window.results=[]
        window.sg.ui.preview=async path=>{
          const result=await preview(path)
          window.results.push(result.superseded?'stale':'shown')
          return result
        }
      })
    }
    const [a,b]=frames
    await page.evaluate(prior?hostSource('modal'):setupHost('modal',oneWay))
    const check=async(locator)=>{
      assert.ok(await locator.evaluate(el=>el===document.activeElement && document.hasFocus()),test)
    }
    const done=async i=>{
      await page.evaluate(i=>window.reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
      await tick()
    }
    const nothing=async()=>assert.equal(await overlay.count(),0)
    const dismiss=async i=>{
      assert.equal(await overlay.locator('pre').textContent(),'read '+i)
      await key('Escape')
      await overlay.waitFor({state:'detached'})
      await tick()
    }
    await row(a,0).press('Enter')
    await key('Tab')
    await check(row(a,1))
    await key('Enter')
    await page.waitForFunction(()=>reads.length===2)
    assert.deepEqual(await page.evaluate(()=>reads.map(r=>r.path)),[path(0),path(1)])
    if(test==='silent'){
      await done(1)
      await a.waitForFunction(()=>window.missed)
      await a.waitForFunction(()=>window.results.length===1)
      await nothing()
      await done(0)
      await nothing()
      assert.deepEqual(await a.evaluate(()=>window.results),['stale','stale'])
      await check(row(a,1))
    }else if(test==='race'){
      // Same-origin test driver only. Force both actions in one browser task.
      await page.evaluate(()=>{
        window.openings=0
        new MutationObserver(records=>{
          for(const record of records) for(const el of record.addedNodes)
            if(el.id==='sg-host-preview') window.openings++
        }).observe(document.body,{childList:true})
        document.querySelector('iframe').contentDocument.querySelector('#nav [data-view=overview]').click()
        reads[1].resolve(new TextEncoder().encode('read 1').buffer)
      })
      await page.waitForFunction(()=>replies.length===1)
      await tick()
      assert.equal(await page.evaluate(()=>openings),oneWay?1:0)
      await done(0)
      await nothing()
      assert.deepEqual(await a.evaluate(()=>window.results),[oneWay?'shown':'stale','stale'])
      if(!oneWay) await check(a.locator(heading))
    }else if(multi){
      await row(b,1).focus()
      if(test==='two-switch'){
        await done(1)
        await nothing()
        await check(row(b,1))
      }else{
        await key('Enter')
        await page.waitForFunction(()=>reads.length===3)
        // The other frame can leave Files while this request is pending.
        if(test==='two-leave') await a.evaluate(sel=>document.querySelector(sel).click(),overview)
        await done(1)
        await nothing()
        await done(2)
        await dismiss(2)
        await check(row(b,1))
        assert.deepEqual(await b.evaluate(()=>window.results),['shown'])
        assert.deepEqual(await page.evaluate(()=>trace),[[0,1],[0,1],[1,1]])
      }
      await done(0)
      await nothing()
      await check(row(b,1))
      assert.deepEqual(await a.evaluate(()=>window.results),['stale','stale'])
    }else if(test==='tab'){
      await key('Tab')
      await check(row(a,10))
      await done(1)
      await dismiss(1)
      await done(0)
      await nothing()
      await check(row(a,10))
      assert.deepEqual(await a.evaluate(()=>window.results),['shown','stale'])
    }else{
      await a.locator(overview).press('Enter')
      await a.locator(heading).waitFor()
      if(!prior){
        await check(a.locator(heading))
        assert.ok(await a.locator(heading).evaluate(el=>{
          const r=el.getBoundingClientRect()
          return r.top>=document.querySelector('#nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
        }))
      }
      if(test!=='overview'){
        await a.locator(files).press('Enter')
        await a.locator(filter).fill('work/0/')
        assert.equal(await row(a,1).count(),0)
      }
      if(test==='fresh'){
        await row(a,0).press('Enter')
        await page.waitForFunction(()=>reads.length===3)
        assert.deepEqual(await page.evaluate(()=>trace),[[0,1],[0,1],[0,2]])
      }
      await done(1)
      if(prior) await dismiss(1)
      else await nothing()
      await done(0)
      await nothing()
      if(test==='fresh'){
        await done(2)
        await dismiss(2)
        await check(row(a,0))
      }else if(!prior) await check(a.locator(test==='overview'?heading:filter))
      else if(test==='overview') assert.equal(await a.evaluate(()=>document.hasFocus()),false)
      const expected=prior?['shown','stale']:['stale','stale']
      if(test==='fresh') expected.push('shown')
      assert.deepEqual(await a.evaluate(()=>window.results),expected)
    }
    for(const frame of frames) assert.equal(await frame.locator('main [role=alert]').count(),0)
    assert.deepEqual(errors,[])
    console.log(oneWay?'RACE':prior?'BASE':'PASS',copy,width,test)
  }catch(err){
    console.error(copy,width,prior,test,errors)
    throw err
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const size of [[390,844],[320,568],[1366,780]]){
      if(silent){
        await run(copy,...size,false,'silent')
        break
      }
      if(oneWay){
        await run(copy,...size,false,'race')
        continue
      }
      for(const test of ['overview','return','tab']) await run(copy,...size,true,test)
      for(const test of ['overview','return','tab','fresh','two-switch','two-same','two-leave','race'])
        await run(copy,...size,false,test)
    }
  }
}finally{await browser.close()}
