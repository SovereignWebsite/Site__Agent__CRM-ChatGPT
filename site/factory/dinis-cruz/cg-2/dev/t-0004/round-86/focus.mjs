// Chromium with synthetic local files only. No writable host API.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import * as crm from './dev/crm/model/crm.mjs'
import {previewTitle} from './title-preview.mjs'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const plainViewport=process.argv.includes('--plain')
const pins={
  fixed:['627c471535a24d95','e8396295c49d39d0','9644d3635fa68c1e'],
  trial:['047089b183c38edf','b376f17dea5adc9d','4ad85724b39a8c6b'],
  design:['c0545c0afcea2ffe','6e8295348bf8cac4','3228dbd2e19daa6b'],
}
function read(path,hash){
  const bytes=readFileSync(path)
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16),hash,path)
  return bytes.toString()
}
async function run(browser,build,folder,width,linked){
  const input=copy(folder)
  const {path,other,request}=input
  const files=input.files
  const root=build+'/vov/', ui=root+'crm-ui/'
  const [html,js,css]=pins[build]
  const pageFile=linked?root+'loader/index.html':ui+'index.html'
  read(pageFile,linked?'0409f435dba4d16d':html)
  const url=pathToFileURL(pageFile).href
  const p=await browser.newPage({colorScheme:width===390?'dark':'light',viewport:{width,height:width===320?568:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  const a={...files}
  const b={...a,[path]:files[path].replace('"r2"','"r3"')}
  const list=Object.keys(a)
  const draft=previewTitle(crm,{files:a,list},request)
  assert.throws(()=>previewTitle(crm,{files:b,list},request),/Stale/)
  const fresh=previewTitle(crm,{files:b,list},{...request,baseText:b[path]})
  const reopen={...b,[path]:fresh.text}
  assert.equal(JSON.parse(fresh.text).x_evidence.revision,'r3')
  const copyText=(name,text)=>name+'\n'+JSON.stringify(JSON.parse(text),null,2)
  await p.addInitScript(({a,reopen,other,js,css})=>{
    window.data=performance.getEntriesByType('navigation')[0]?.type==='reload'?reopen:a
    window.fail=false; window.calls=0
    const vfs={}
    async function list(){
      window.calls++
      if(window.fail==='empty')return []
      if(this!==vfs)throw Error('receiver')
      return ['manifest.json',...Object.keys(data)].map(path=>({path,name:path.split('/').pop(),type:'file'}))
    }
    async function readText(path){
      window.calls++
      if(this!==vfs||window.fail==='both'&&path!=='manifest.json'||window.fail==='one'&&path===other)throw Error('offline')
      return path==='manifest.json'?JSON.stringify({schema:'crm.vault/1',owner:'Example',name:'Example',synthetic:true,confidential:false,layout:'board/1'}):data[path]
    }
    Object.defineProperties(vfs,{
      list:{get:()=>list.bind(vfs)},readText:{get:()=>readText.bind(vfs)}
    })
    window.sg={app:{writable:false},vfs,loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{a,reopen,other,js:read(ui+'app.js',js),css:read(ui+'app.css',css)})
  await p.goto(url)
  const rows=p.locator('.task-list summary')
  const row=p.locator('details[data-path="'+path+'"]')
  const summary=row.locator('summary')
  const refresh=p.locator('.task-head button')
  const global=p.getByRole('button',{name:'Check a draft by path'})
  const cdp=await p.context().newCDPSession(p)
  const initial=p.viewportSize()
  const frames=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))))
  const tab=key=>p.keyboard.press(key||'Tab')
  const active=()=>p.evaluate(()=>document.activeElement.innerText)
  const focusDescription=async()=>{
    const {nodes}=await cdp.send('Accessibility.getFullAXTree')
    const focus=nodes.find(n=>n.role.value==='button'&&n.properties?.some(a=>a.name==='focused'&&a.value.value))
    assert.ok(focus)
    return focus.description?.value||''
  }
  await summary.waitFor()
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  assert.equal(await rows.count(),2)
  await refresh.focus()
  await tab()
  assert.equal(await active(),'Skip to record counts')
  let tabs=1
  while(++tabs<=14){
    await tab()
    if(await active()==='Check a draft by path')break
  }
  assert.equal(tabs,2)
  if(plainViewport){
    // Use real Tab navigation and the browser's own viewport throughout.
    const field=p.locator('#draft-check-path textarea')
    const skip=p.getByRole('button',{name:'Skip to record counts'})
    await tab('Enter')
    assert.ok(await field.evaluate(el=>el===document.activeElement))
    await field.fill(copyText(path,draft.text))
    await tab('Shift+Tab')
    await tab('Shift+Tab')
    await frames()
    assert.ok(await skip.evaluate(el=>el===document.activeElement))
    const gap=await skip.evaluate(el=>el.getBoundingClientRect().top-document.getElementById('nav').getBoundingClientRect().bottom)
    if(build==='fixed')assert.ok(gap>=0,String(gap))
    // Queue a resize and activate the shortcut before the animation frame.
    await skip.evaluate(el=>{
      window.dispatchEvent(new Event('resize'))
      el.click()
    })
    await frames()
    assert.ok(await p.evaluate(()=>{
      const h=document.activeElement, r=h.getBoundingClientRect()
      return h.matches('.record-counts') && r.top>=document.getElementById('nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
    }))
    assert.equal(await field.inputValue(),copyText(path,draft.text))
    assert.deepEqual(errors,[])
    console.log(build,width,linked?'linked':'direct',gap,'PASS')
  }else{
    const positions=[]
    async function shrink(toggle,field){
      await toggle.press('Enter')
      await field.fill(copyText(path,draft.text))
      await field.evaluate(el=>el.setSelectionRange(12,19))
      await frames()
      assert.ok(await field.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return r.top>=document.getElementById('nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
      }), 'editor should start in view')
      async function measure(){
        await frames()
        const v=await field.evaluate(el=>{
          const rect=n=>n.getBoundingClientRect()
          const r=rect(el), menu=rect(document.getElementById('nav'))
          const actions=rect(el.closest('.draft-check').querySelector('.draft-actions'))
          const bottom=visualViewport.height+visualViewport.offsetTop
          return {top:r.top,field:r.height,actions:actions.height,end:actions.bottom,menu:menu.bottom,
            bottom, fits:r.top>=Math.max(menu.bottom,visualViewport.offsetTop)&&actions.bottom<=bottom,
            focus:el===document.activeElement,range:[el.selectionStart,el.selectionEnd]}
        })
        assert.ok(v.focus)
        assert.deepEqual(v.range,[12,19])
        assert.equal(await field.inputValue(),copyText(path,draft.text))
        return v
      }
      const full=(await measure()).field
      // Model a smaller visible area without changing CSS viewport units.
      const visible=async(space,offset)=>{
        await p.evaluate(({space,offset})=>{
          const edge=Math.max(offset,document.getElementById('nav').getBoundingClientRect().height)
          Object.defineProperties(visualViewport,{
            height:{configurable:true,value:edge+space-offset},
            offsetTop:{configurable:true,value:offset}
          })
          visualViewport.dispatchEvent(new Event('resize'))
        },{space,offset})
        assert.deepEqual(p.viewportSize(),initial)
        return measure()
      }
      const normal=await visible(144,36)
      await field.evaluate(el=>el.style.marginBottom='22px')
      const spaced=await visible(144,36)
      await field.evaluate(el=>el.style.removeProperty('margin-bottom'))
      await visible(144,36)
      await tab('Shift+Tab')
      await tab('Shift+Tab')
      const previous=await p.evaluateHandle(()=>document.activeElement)
      const focusBox=()=>p.evaluate(()=>{
        const r=document.activeElement.getBoundingClientRect()
        const top=Math.max(document.getElementById('nav').getBoundingClientRect().bottom,visualViewport.offsetTop)
        const bottom=visualViewport.height+visualViewport.offsetTop
        return [document.activeElement.tagName,Math.round(r.top-top),Math.round(bottom-r.bottom),
          r.top>=top && r.bottom<=bottom]
      })
      await frames()
      const during=await focusBox()
      await p.evaluate(()=>{
        delete visualViewport.height
        delete visualViewport.offsetTop
        visualViewport.dispatchEvent(new Event('resize'))
      })
      await frames()
      assert.ok(await previous.evaluate(el=>el===document.activeElement && !el.closest('.draft-check')))
      const after=await focusBox()
      const restored=await field.evaluate(el=>el.getBoundingClientRect().height)
      const type=await field.evaluate(el=>el.closest('details')?'row':'path')
      if(type==='path')assert.equal(await active(),'Skip to record counts')
      else assert.ok(await summary.evaluate(el=>el===document.activeElement))
      if(build!=='trial'){
        assert.ok(normal.fits && spaced.fits,JSON.stringify({normal,spaced}))
        assert.equal(restored,full)
      }
      if(build==='fixed')assert.ok(during[3]&&after[3],JSON.stringify({type,width,during,after}))
      positions.push(type,normal.fits,spaced.fits,restored===full,during[3],after[3])
      await tab()
      await tab()
      await measure()
      if(type==='path'){
        await visible(144,36)
        for(const name of ['Compare text','Cancel']){
          await tab()
          assert.equal(await active(),name)
        }
        await tab()
        await frames()
        assert.ok(await rows.first().evaluate(el=>el===document.activeElement))
        const forward=await focusBox()
        await p.evaluate(()=>{
          delete visualViewport.height
          delete visualViewport.offsetTop
          visualViewport.dispatchEvent(new Event('resize'))
        })
        await frames()
        const closed=await focusBox()
        if(build==='fixed')assert.ok(forward[3]&&closed[3],JSON.stringify({width,forward,closed}))
        positions.push(forward[3],closed[3])
        for(let i=0;i<3;i++)await tab('Shift+Tab')
        await measure()
      }
      await tab('Shift+Tab')
      await tab('Escape')
      assert.equal(await field.inputValue(),'')
      assert.equal(await toggle.getAttribute('aria-expanded'),'false')
      assert.equal(await focusDescription(),'')
      await p.setViewportSize(initial)
      await frames()
    }
    const field=p.locator('#draft-check-path textarea')
    await shrink(global,field)
    await summary.press('Enter')
    await shrink(row.getByRole('button',{name:/Compare a draft/}),row.locator('textarea'))
    await p.reload()
    await global.waitFor()
    for(const [text,want] of [[draft.text,'Text differs'],[fresh.text,'matches this copy']]){
      const calls=await p.evaluate(()=>window.calls)
      await global.press('Enter')
      await field.fill(copyText(path,text))
      await tab()
      assert.equal(await active(),'Compare text')
      await tab('Enter')
      const result=await p.locator('#draft-check-path-result').innerText()
      assert.ok(result.includes(want),result)
      {
        const stage=crm.TASK_STAGES.find(s=>s.id===JSON.parse(reopen[path]).stage).name
        assert.ok(result.startsWith('t-0042 · '+stage+'. '),result)
      }
      assert.equal(await focusDescription(),result)
      assert.equal(await field.inputValue(),'')
      assert.equal(await p.evaluate(()=>window.calls),calls)
    }
    // An interrupted comparison must not return to a previous paste or verdict.
    for(const failure of ['one','both']){
      await global.press('Enter')
      await field.fill('synthetic-unsubmitted')
      const saved=await field.elementHandle()
      await p.evaluate(f=>window.fail=f,failure)
      await refresh.press('Enter')
      await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
      assert.equal(await saved.evaluate(el=>el.value),'')
      assert.equal(await global.count(),0)
      assert.ok(await p.evaluate(()=>!taskLoad))
      await p.evaluate(()=>window.fail=false)
      await refresh.press('Enter')
      await global.waitFor()
      assert.equal(await field.inputValue(),'')
      assert.equal(await p.locator('#draft-check-path-result').innerText(),'')
      assert.equal(await rows.count(),2)
    }
    await global.press('Enter')
    await field.fill(copyText(path,fresh.text))
    const old=await field.elementHandle()
    await p.evaluate(()=>{
      const box=document.activeElement.closest('.draft-check')
      window.oldBox=box
      window.fail='empty'
      visualViewport.dispatchEvent(new Event('resize'))
      document.querySelector('.task-head button').click()
    })
    await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('0 open tasks'))
    assert.equal(await rows.count(),0)
    assert.equal(await global.count(),0)
    assert.equal(await old.evaluate(el=>el.value),'')
    await p.evaluate(()=>window.fail=false)
    await refresh.press('Enter')
    await global.waitFor()
    assert.equal(await rows.count(),2)
    const before=await p.evaluate(()=>window.calls)
    await old.evaluate((el,text)=>{
      el.value=text
      window.oldBox.querySelector('.draft-actions button').click()
    },copyText(path,fresh.text))
    assert.equal(await old.evaluate(el=>el.value),'')
    assert.equal(await p.evaluate(()=>window.oldBox.querySelector('[role=status]').textContent),'')
    assert.equal(await p.evaluate(()=>window.calls),before)
    assert.equal(await p.locator('#draft-check-path-result').innerText(),'')
    assert.deepEqual(errors,[])
    console.log(build,folder,width,linked?'linked':'direct',tabs,...positions,'PASS')
  }
  await p.close()
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  if(plainViewport){
    for(const width of [320,390,1366])for(const linked of [false,true])
      await Promise.all(['design','fixed'].map(build=>run(browser,build,'crm',width,linked)))
  }else{
    for(const folder of ['crm','board'])for(const width of [390,1366,320])for(const linked of [false,true])
      await Promise.all(Object.keys(pins).map(build=>run(browser,build,folder,width,linked)))
  }
}finally{await browser.close()}
