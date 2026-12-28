import assert from 'node:assert/strict'
import {inputs,verified,chromium} from './fixture.mjs'
import {setupHost,setupChild} from './setup.mjs'

const prior=process.env.PRIOR_NAV==='1'
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const args=process.argv.slice(2)
const path=i=>'work/'+i+'/t-0042.json'
const loss=args[0]==='--loss'
if(loss) args.shift()
assert.ok(!prior || !loss)
const modes=loss?['lost-request','lost-reply']:prior?['boundary']:['boundary','normal','silent','wrong','late','input','retry']
async function run(copy,width,height,mode){
  const boundary=loss || mode==='boundary'
  const blocked=mode==='lost-request'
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
      // The test parent and child share an origin for observation only.
      window.departures=[]
      window.addEventListener('crm:view',()=>{
        if(document.querySelector('h2.record-counts')){
          departures.push({at:performance.now(),dialog:!!parent.document.querySelector('#sg-host-preview')})
        }
      })
      window.addEventListener('click',event=>{
        if(event.target.closest('#nav [data-view=overview]')) window.navStartedAt??=performance.now()
      },true)
    })
    await page.evaluate(mode=>{
      window.historyOfDialogs=[]
      window.addEventListener('message',e=>{
        if(e.data?.previewLeft && ['silent','lost-request'].includes(mode)){
          window.lost=true
          e.stopImmediatePropagation()
        }
      })
      new MutationObserver(changes=>{
        for(const change of changes) for(const el of change.addedNodes)
          if(el.id==='sg-host-preview'){
            const doc=document.querySelector('iframe').contentDocument
            historyOfDialogs.push(doc.querySelector('h2.record-counts')?'overview':'files')
          }
      }).observe(document.body,{childList:true})
    },mode)
    let host=setupHost('modal')
    function inject(marker,replacement){
      assert.equal(host.split(marker).length,2)
      host=host.replace(marker,replacement)
    }
    if(boundary){
      const end='finish(document.hasFocus())'
      inject(end,`(frame.contentDocument.querySelector('#nav [data-view=overview]').click(),${end})`)
    }
    if(['late','wrong','input','retry'].includes(mode)){
      inject('port.postMessage({closed:visit,id})',`
        window.held=true
        window.release=()=>{port.postMessage({closed:visit,id});port.close()}
        if('${mode}'==='wrong'){
          port.postMessage({closed:visit+1,id})
          port.postMessage({closed:visit,id:id+'x'})
        }
        return`)
    }
    if(mode==='lost-reply') inject('port.postMessage({closed:visit,id})','window.lost=true')
    await page.evaluate(host)
    await row(0).press('Enter')
    await key('Tab')
    assert.ok(await active(row(1)))
    await key('Enter')
    await page.waitForFunction(()=>reads.length===2)
    let replies=0
    async function finish(i){
      await page.evaluate(i=>reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
      await page.waitForFunction(n=>window.replies.length===n,++replies)
      await settle()
    }
    const heading=frame.locator('h2.record-counts')
    if(boundary) await finish(1)
    else if(mode==='input'||mode==='retry'){
      await frame.evaluate(mode=>{
        document.querySelector('#nav [data-view=overview]').click()
        if(mode==='retry'){
          document.activeElement.click()
        }else{
          const f=document.querySelector('#file-filter')
          f.focus()
          f.value='work/1/'
          f.dispatchEvent(new Event('input',{bubbles:true}))
        }
      },mode)
      await page.waitForFunction(()=>window.held)
      await page.evaluate(()=>window.release())
      await page.waitForTimeout(240)
      assert.equal(await heading.count(),0)
      if(mode==='input'){
        assert.ok(await active(filter))
        assert.equal(await filter.inputValue(),'work/1/')
      }else{
        await page.waitForFunction(()=>reads.length===3)
        await finish(2)
        assert.equal(await overlay.locator('pre').textContent(),'read 2')
        await key('Escape')
        await overlay.waitFor({state:'detached'})
        await settle()
        assert.ok(await active(row(1)))
      }
    }else{
      await frame.locator('#nav [data-view=overview]').press('Enter')
      if(mode==='wrong'){
        await page.waitForFunction(()=>window.held)
        await settle()
        assert.equal(await heading.count(),0)
        await page.evaluate(()=>window.release())
      }
      if(mode==='silent') await page.waitForFunction(()=>window.lost)
    }
    const stay=['input','retry'].includes(mode)
    if(!stay){
      await heading.waitFor()
      if(mode==='late') await page.evaluate(()=>window.release())
      if(loss) assert.ok(await page.evaluate(()=>window.lost))
      if(blocked){
        assert.equal(await overlay.locator('pre').textContent(),'read 1')
        assert.equal(await active(heading),false)
        await key('Escape')
        await overlay.waitFor({state:'detached'})
        await settle()
      }else assert.ok(await active(heading))
    }
    if(!boundary) await finish(1)
    await finish(0)
    const changes=await frame.evaluate(()=>departures.map(d=>[Math.round(d.at-window.navStartedAt),d.dialog]))
    const dialogs=await page.evaluate(()=>historyOfDialogs)
    assert.equal(changes.length,stay?0:1)
    if(!stay){
      if(!blocked || process.env.TEST_RECOVERY==='1') assert.ok(await active(heading))
      assert.ok(Number.isFinite(changes[0][0]))
      assert.equal(changes[0][1],blocked)
      if(loss||mode==='late'||mode==='silent') assert.ok(changes[0][0]>=175)
    }
    const expected=boundary?[prior?'overview':'files']:mode==='retry'?['files']:[]
    assert.deepEqual(dialogs,expected)
    assert.equal(await overlay.count(),0)
    assert.deepEqual(await frame.evaluate(()=>results),mode==='retry'?['stale','stale','shown']:['stale','stale'])
    assert.deepEqual(errors,[])
    const verdict=blocked && process.env.TEST_RECOVERY!=='1'?'REPRO':prior?'BASE':'PASS'
    console.log(verdict,copy,width,mode,dialogs[0]||'-',changes[0]?.[0]??'-',
      stay?'stay':await active(heading)?'heading':'unfocused')
  }catch(e){console.error(copy,width,mode,errors);throw e}
  finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const [width,height] of [[390,844],[320,568],[1366,780]])
      for(const mode of modes) await run(copy,width,height,mode)
  }
}finally{await browser.close()}
