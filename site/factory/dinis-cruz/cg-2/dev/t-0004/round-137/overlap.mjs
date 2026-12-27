// Generated offline copies only. Hold responses independently of keyboard order.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const variants=['dev','dev-fallback','focus','focus-fallback']
const args=process.argv.slice(2)
const control=args[0]==='--control'
if(control) assert.equal(args.length,1)
else for(const copy of args) assert.ok(variants.includes(copy))
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const message='Preview unavailable. Activate this file again to retry.'
async function run(copy,root,revision,width,height){
  const url=pathToFileURL('round137/'+copy+'/exercise/'+root+'-'+revision+'.html').href
  const mobile=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,offline:true})
  page.setDefaultTimeout(9000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
  const rows=page.locator('main button[data-file-path]')
  const a=rows.nth(32), b=rows.nth(33)
  const filter=page.getByLabel('Filter files'), query='  T-0042 '
  const toggle=page.locator('#exercise-toggle')
  const source=page.locator('main pre')
  const session=await page.context().newCDPSession(page)
  const activate=el=>mobile?el.tap():el.press('Enter')
  const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  try{
    await page.goto(url)
    await activate(page.locator('#nav [data-view="files"]'))
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),copy.endsWith('fallback')?'crm-ui-fallback/':'subvaults/crm-ui/')
    await filter.fill(query)
    assert.equal(await rows.count(),65)
    const names=[await a.innerText(),await b.innerText()]
    assert.equal(names[0],root+'/tasks/t-0042.json')
    assert.notEqual(names[0],names[1])
    await activate(a)
    const record=JSON.parse(await source.innerText())
    assert.equal(record.x_evidence.revision,revision)
    await activate(toggle)
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    await activate(page.locator('main .crumbs button'))
    await a.waitFor()
    await page.evaluate(()=>{
      const requests=[], added=[]
      const observer=new MutationObserver(records=>{
        for(const r of records) for(const n of r.addedNodes)
          if(n.matches?.('[role=alert]')) added.push(n.id)
      })
      observer.observe(document.querySelector('main'),{childList:true,subtree:true})
      window.trial={requests,added,observer,lists:window.__lists.length}
      window.sg.ui.preview=path=>new Promise((resolve,reject)=>requests.push({path,resolve,reject}))
    })
    async function finish(index,row,result){
      const path=await page.evaluate(([i,outcome])=>{
        const request=window.trial.requests[i]
        if(outcome==='reject') request.reject(Error('synthetic-detail'))
        else request.resolve({ok:outcome==='ok'})
        return request.path
      },[index,result])
      assert.equal(path,names[row])
      await frame()
    }
    async function inspect(focus,expected,insertions){
      const {nodes}=await session.send('Accessibility.getFullAXTree')
      const active=nodes.filter(n=>!n.ignored)
      const alerts=active.filter(n=>n.role.value==='alert')
      const prop=(node,key)=>node.properties.find(p=>p.name===key)?.value
      assert.equal(alerts.length,expected.length)
      const state=await page.evaluate(()=>{
        const trial=window.trial
        return [trial.added.length,window.__lists.length-trial.lists,document.body.innerText.includes('synthetic-detail')]
      })
      assert.equal(state[0],insertions,'Unexpected number of inserted alerts')
      assert.equal(state[1],0)
      assert.equal(state[2],false)
      assert.equal(await source.count(),0)
      assert.equal(await filter.inputValue(),query)
      const ids=[]
      for(const [i,row] of [a,b].entries()){
        const buttons=active.filter(n=>n.role.value==='button' && n.name?.value===names[i])
        assert.equal(buttons.length,1)
        const button=buttons[0]
        assert.equal(!!prop(button,'focused')?.value,i===focus)
        const relation=prop(button,'describedby')
        const id=await row.getAttribute('aria-describedby')
        if(!expected.includes(i)){
          assert.equal(id,null)
          assert.equal(relation,undefined)
          assert.equal(button.description?.value??'','')
          continue
        }
        assert.ok(id)
        assert.equal(button.description.value,message)
        assert.equal(relation.relatedNodes.length,1)
        const ref=relation.relatedNodes[0]
        assert.equal(ref.idref,id)
        assert.ok(await row.evaluate(el=>el.nextElementSibling.id===el.getAttribute('aria-describedby')),'Wrong file owns this warning')
        const alert=alerts.find(n=>n.backendDOMNodeId===ref.backendDOMNodeId)
        assert.ok(alert)
        assert.equal(prop(alert,'live').value,'assertive')
        assert.equal(prop(alert,'atomic').value,true)
        ids[i]=ref.backendDOMNodeId
      }
      assert.equal(new Set(ids.filter(Boolean)).size,expected.length)
      return ids
    }
    async function visible(row){
      const clearance=await row.evaluate(el=>{
        const vp=visualViewport
        return [el.getBoundingClientRect().top-Math.max(vp.offsetTop,document.querySelector('#nav').getBoundingClientRect().bottom),
          vp.offsetTop+vp.height-el.nextElementSibling.getBoundingClientRect().bottom]
      })
      assert.ok(clearance.every(n=>n>=0),JSON.stringify({copy,root,revision,width,clearance}))
    }

    // A superseded failure must never insert even a transient alert.
    await a.press('Enter')
    await page.keyboard.press('Enter')
    await finish(1,0,'ok')
    await finish(0,0,'reject')
    await inspect(0,[],0)
    await page.keyboard.press('Enter')
    await finish(2,0,'reject')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await finish(3,1,'negative')
    const pair=await inspect(1,[0,1],2)
    if(control){
      // Both sentences match. Exchange only the links and leave focus intact.
      const swap=()=>rows.evaluateAll(buttons=>{
        const [x,y]=buttons.slice(32,34)
        const key='aria-describedby'
        const prev=x.getAttribute(key)
        x.setAttribute(key,y.getAttribute(key))
        y.setAttribute(key,prev)
      })
      await swap()
      await assert.rejects(inspect(1,[0,1],2),{code:'ERR_ASSERTION',message:/^Wrong file owns this warning/})
      await swap()
      assert.deepEqual(await inspect(1,[0,1],2),pair)
    }
    await page.keyboard.press('Shift+Tab')
    await frame()
    assert.deepEqual(await inspect(0,[0,1],2),pair)
    await visible(a)
    await page.keyboard.press('Enter')
    await finish(4,0,'ok')
    assert.equal((await inspect(0,[1],2))[1],pair[1])

    // A valid late response for row 33 must leave row 34 focused and usable.
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await frame()
    await visible(b)
    await finish(5,0,'reject')
    const later=await inspect(1,[0,1],3)
    assert.equal(later[1],pair[1])
    assert.notEqual(later[0],pair[0])
    await visible(b)
    await page.keyboard.press('Enter')
    await finish(6,1,'ok')
    assert.equal((await inspect(1,[0],3))[0],later[0])
    await page.keyboard.press('Shift+Tab')
    await frame()
    await visible(a)
    await page.keyboard.press('Enter')
    await finish(7,0,'ok')
    await inspect(0,[],3)
    if(control){
      // A final snapshot alone misses this insertion and synchronous removal.
      await a.evaluate(button=>{
        const transient=document.createElement('div')
        transient.setAttribute('role','alert')
        transient.textContent='Synthetic stale warning'
        button.after(transient)
        transient.remove()
      })
      await assert.rejects(inspect(0,[],3),{code:'ERR_ASSERTION',message:/^Unexpected number of inserted alerts/,actual:4,expected:3})
      await inspect(0,[],4)
    }
    assert.equal(await page.evaluate(()=>{trial.observer.disconnect();return trial.requests.length}),8)
    await activate(toggle)
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await activate(a)
    assert.deepEqual(JSON.parse(await source.innerText()),record)
    assert.deepEqual(errors,[])
    console.log(control?'CONTROLS PASSED':'PASS',copy,root,revision,width)
  }finally{await page.close()}
}
try{
  if(control) await run('dev','crm','r2',320,568)
  else for(const copy of args.length?args:variants) for(const root of ['crm','board'])
    for(const revision of ['r2','r3']) for(const size of [[320,568],[390,844],[760,390],[1366,780]])
      await run(copy,root,revision,...size)
}finally{await browser.close()}
