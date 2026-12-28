import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupChild,setupHost} from './setup.mjs'

const prior=process.env.PRIOR_OWNER==='1'
const args=process.argv.slice(2)
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const path=i=>'work/'+i+'/t-0042.json'
const row=i=>'button[data-file-path="'+path(i)+'"]'
const active=locator=>locator.evaluate(n=>n===document.activeElement && document.hasFocus())
async function run(copy,width,height,mode,grant){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width,height}})
  page.setDefaultTimeout(8500)
  const errors=[]
  const label=[copy,width,mode,grant?'externalLinks':'default']
  page.on('pageerror',e=>errors.push(e.message))
  const url='https://crm-host.invalid/'
  await page.route('**/*',route=>{
    if(route.request().url()===url && route.request().frame()===page.mainFrame())
      return route.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:0}</style><body>'})
    errors.push('unexpected request')
    return route.abort()
  })
  const overlay=page.locator('#sg-host-preview')
  const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const parentIndex=()=>page.evaluate(()=>[...document.querySelectorAll('iframe')].indexOf(document.activeElement))
  async function add(){
    const handle=await page.evaluateHandle(({html,grant})=>{
      const el=document.createElement('iframe')
      el.setAttribute('sandbox','allow-scripts allow-forms'+(grant?' allow-popups allow-popups-to-escape-sandbox':''))
      el.srcdoc=html
      document.body.append(el)
      return el
    },{html,grant})
    const frame=await handle.asElement().contentFrame()
    await frame.locator('#nav [data-view=files]').press('Enter')
    assert.equal(await frame.evaluate(()=>self.origin),'null')
    assert.ok(await handle.evaluate(el=>el.contentDocument===null))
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
    assert.ok(await active(button))
    if(mode==='escape') await page.keyboard.press('Escape')
    else await button.tap()
    await overlay.waitFor({state:'detached'})
    await settle()
  }
  try{
    await page.goto(url)
    assert.equal(await page.evaluate(()=>self.origin),new URL(url).origin)
    const a=await add(), b=await add()
    await page.evaluate(mode=>{
      const frames=[...document.querySelectorAll('iframe')]
      window.opened=[]
      window.requests=[]
      new MutationObserver(changes=>{
        for(const change of changes) for(const el of change.addedNodes)
          if(el.id==='sg-host-preview') opened.push(el.querySelector('pre')?.textContent)
      }).observe(document.body,{childList:true})
      window.addEventListener('message',e=>{
        const index=frames.findIndex(f=>f.contentWindow===e.source)
        if(e.data?.__sgCmdType==='ui') requests.push([index,e.origin])
        if(mode==='lost' && index===0 && e.data?.previewLeft){
          window.dropped=true
          e.stopImmediatePropagation()
        }
      })
    },mode)
    await page.evaluate(setupHost('modal'))
    await a.locator(row(0)).press('Enter')
    await page.keyboard.press('Tab')
    assert.ok(await active(a.locator(row(1))))
    await page.keyboard.press('Enter')
    await page.waitForFunction(()=>reads.length===2)
    const early=mode==='filter'||mode==='second'
    const target=b.locator(row(1))
    if(early){
      const dest=mode==='filter'?b.locator('#file-filter'):target
      await dest.tap()
      assert.ok(await active(dest))
      if(mode==='second') await page.waitForFunction(()=>reads.length===3)
    }
    await finish(1,1)
    const expected=early?[]:['read 1']
    assert.deepEqual(await page.evaluate(()=>opened),expected)
    if(!early){
      if(mode==='depart'||mode==='lost'){
        // Force the already open app to navigate behind the modal.
        await a.evaluate(()=>document.querySelector('#nav [data-view=overview]').click())
        await a.locator('h2.record-counts').waitFor()
        if(mode==='lost'){
          await page.waitForFunction(()=>window.dropped)
          await close(1)
        }else{
          await overlay.waitFor({state:'detached'})
          await settle()
        }
        assert.ok(await active(a.locator('h2.record-counts')))
      }else{
        await close(1)
        assert.ok(await active(a.locator(row(1))))
      }
      assert.equal(await parentIndex(),0)
    }
    if(mode!=='second') await target.tap()
    await page.waitForFunction(()=>reads.length===3)
    await finish(0,2)
    assert.equal(await overlay.count(),0)
    assert.ok(await active(target))
    const index=await parentIndex()
    await finish(2,3)
    assert.deepEqual(await page.evaluate(()=>requests),[0,0,1].map(i=>[i,'null']))
    assert.deepEqual(await page.evaluate(()=>reads.map(r=>r.path)),[path(0),path(1),path(1)])
    if(prior && !await overlay.count()){
      assert.equal(index,0)
      assert.ok(await page.evaluate(()=>replies[2].result.superseded))
      assert.deepEqual(await page.evaluate(()=>opened),expected)
      assert.deepEqual(errors,[])
      console.log('REPRO',...label,'rejected')
      return
    }
    assert.equal(index,1)
    await close(2)
    assert.equal(await parentIndex(),1)
    assert.ok(await active(target))
    const rect=await target.boundingBox()
    assert.ok(rect.x>=0 && rect.y>=0 && rect.x+rect.width<=width && rect.y+rect.height<=height)
    assert.deepEqual(await page.evaluate(()=>opened),[...expected,'read 2'])
    assert.deepEqual(errors,[])
    console.log('PASS',...label)
  }catch(e){console.error(label,errors,await page.evaluate(()=>[window.opened,window.requests]));throw e}
  finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const [w,h] of [[390,844],[320,568],[1366,780]])
      for(const grant of [false,true])
        for(const mode of ['tap','escape','depart','lost','filter','second']) await run(copy,w,h,mode,grant)
  }
}finally{await browser.close()}
