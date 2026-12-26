import assert from 'node:assert/strict'

// Run after checkReturn. Keep this path in the listing while its read fails.
export async function checkPreview(app,path,record,prior=false,touch=false){
  const button=app.getByRole('button',{name:path,exact:true})
  const filter=app.getByLabel('Filter files')
  const alert=app.locator('main [role=alert]')
  const source=app.locator('main pre')
  const query='  T-0042 '
  const activate=el=>touch?el.tap():el.press('Enter')
  await activate(app.locator('#nav [data-view="files"]'))
  await filter.fill(query)
  await activate(button)
  assert.deepEqual(JSON.parse(await source.innerText()),record)
  await app.evaluate(async path=>{
    const {vfs,ui}=window.sg
    const read=vfs.readText, preview=ui.preview
    const marker='synthetic-private-detail'
    window.testPreview={calls:[],restore:async()=>{
      vfs.readText=read
      ui.preview=preview
      await start()
      delete window.testPreview
    }}
    vfs.readText=async p=>{
      if(p===path) throw Error(marker)
      return read(p)
    }
    ui.preview=p=>{
      const test=window.testPreview
      test.calls.push(p)
      switch(test.mode){
        case 'throw': throw Error(marker)
        case 'reject': return Promise.reject(Error(marker))
        case 'late': return new Promise((resolve,reject)=>{
          test.finish=ok=>ok?resolve({ok:true}):reject(Error(marker))
        })
        case 'okFalse': return Promise.resolve({ok:false,error:marker})
        case 'okOnly': return Promise.resolve({ok:false})
        case 'successFalse': return Promise.resolve({success:false})
        case 'error': return Promise.resolve({error:marker})
        case 'false': return Promise.resolve(false)
        case 'void': return Promise.resolve()
        default: return preview(p)
      }
    }
    await start()
  },path)
  assert.equal(await source.count(),0)
  await activate(app.locator('main .crumbs button'))
  const count=()=>app.evaluate(()=>[window.__lists.length,window.textReads])
  const before=await count()
  const calls=[]
  async function attempt(mode){
    await app.evaluate(m=>{window.testPreview.mode=m},mode)
    await activate(button)
    calls.push(path)
    assert.deepEqual(await app.evaluate(()=>window.testPreview.calls),calls)
    assert.deepEqual(await count(),before)
  }
  async function check(warn){
    assert.equal(await filter.inputValue(),query)
    assert.equal(await source.count(),0)
    assert.equal(await alert.count(),warn?1:0)
    assert.equal(await app.locator('body').innerText().then(s=>s.includes('synthetic-private-detail')),false)
    assert.ok(await button.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return document.activeElement===el && r.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
        r.bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth
    }),'File button lost focus or moved out of view')
    const id=await button.getAttribute('aria-describedby')
    if(!warn) return assert.equal(id,null)
    assert.ok(id)
    assert.equal(await alert.getAttribute('id'),id)
    assert.equal(await alert.innerText(),'Preview unavailable. Activate this file again to retry.')
    assert.ok(await alert.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return r.height>0 && r.top>=document.querySelector('#nav').getBoundingClientRect().bottom && r.bottom<=innerHeight
    }),'Retry message outside viewport')
  }
  await check(false)
  for(const mode of prior?['reject','okFalse']:['reject','okFalse','okOnly','successFalse','error','false','throw']){
    await attempt(mode)
    await check(!prior)
  }
  if(!prior){
    await attempt('success')
    await check(false)
    // Older completions must neither resurrect nor clear the latest warning.
    for(const olderSuccess of [false,true]){
      await attempt('late')
      await check(false)
      await attempt(olderSuccess?'reject':'success')
      await app.evaluate(ok=>window.testPreview.finish(ok),olderSuccess)
      await check(olderSuccess)
    }
    await attempt('void')
    await check(false)
    await attempt('late')
    await filter.fill('t-0043')
    await app.evaluate(()=>window.testPreview.finish(false))
    assert.equal(await button.count(),0)
    assert.equal(await alert.count(),0)
    assert.ok(await filter.evaluate(el=>el===document.activeElement))
  }
  await app.evaluate(()=>window.testPreview.restore())
  await activate(app.locator('#nav [data-view="files"]'))
  await filter.fill(query)
  await activate(button)
  assert.deepEqual(JSON.parse(await source.innerText()),record)
  assert.equal(await alert.count(),0)
}
