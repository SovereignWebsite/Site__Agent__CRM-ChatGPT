// Disposable synthetic pages only. No native device or remote save claims.
import assert from 'node:assert/strict'

export async function checkDismissal({fresh,width,control,match,staleFile,wrong,matches,stale,review,generic}) {
  const {page,field,choose}=fresh
  const picker=page.getByLabel('Check a downloaded draft')
  const result=page.locator('#comparison-result')
  const prompt='No file selected. Choose a draft to compare.'
  const source=await page.evaluate(()=>JSON.stringify(RAWTEXT))
  const title=await field.inputValue()
  assert.equal(title,'Keep  these spaces')
  // The previous selection in the move replay was a match.
  assert.ok((await result.textContent()).startsWith(matches))
  await picker.evaluate(el=>{
    const log=window.probe={clicks:0,cancels:0,silent:true,writes:0}
    el.addEventListener('click',e=>{if(e.isTrusted) log.clicks++})
    // Suppress delivery only. Leave Chromium's default input activation intact.
    document.addEventListener('cancel',e=>{
      if(e.target!==el || !e.isTrusted) return
      log.cancels++
      if(log.silent) e.stopImmediatePropagation()
    },true)
    new MutationObserver(records=>{log.writes+=records.length})
      .observe(document.querySelector('#comparison-result'),{childList:true,characterData:true,subtree:true})
  })
  async function dismiss(key,silent) {
    const next=await page.evaluate(silent=>{
      window.probe.silent=silent
      window.probe.writes=0
      return window.probe.cancels+1
    },silent)
    if(key==='tap') await picker.tap()
    else if(key==='click') await picker.click()
    else await page.keyboard.press(key)
    await page.waitForFunction(n=>window.probe.cancels===n,next)
    const {clicks,writes}=await page.evaluate(()=>window.probe)
    assert.equal(clicks,next)
    assert.equal(writes,control && silent?0:1,'Unexpected number of status mutations')
    if(!control || !silent) assert.equal(await result.textContent(),prompt)
  }
  async function hold(json) {
    await picker.evaluate(el=>{
      if(el!==document.activeElement) throw Error('Expected picker focus')
      const read=File.prototype.arrayBuffer
      File.prototype.arrayBuffer=function(){
        File.prototype.arrayBuffer=read
        return new Promise((resolve,reject)=>{
          window.finishRead=async fail=>{
            delete window.finishRead
            if(fail) reject(new Error('Synthetic read failure'))
            else resolve(await read.call(this))
          }
        })
      }
    })
    await picker.setInputFiles({name:'proposal.json',mimeType:'application/json',buffer:Buffer.from(json)})
    await page.waitForFunction(()=>typeof window.finishRead==='function')
    assert.equal(await result.textContent(),'Checking the selected file…')
  }
  async function release(fail=false) {
    await page.evaluate(async fail=>{
      window.probe.writes=0
      await window.finishRead(fail)
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    },fail)
  }
  async function intact() {
    assert.equal(await field.inputValue(),title)
    assert.equal(await picker.inputValue(),'')
    assert.equal(await page.evaluate(()=>JSON.stringify(RAWTEXT)),source)
    assert.ok(await picker.evaluate(el=>el===document.activeElement))
    assert.equal(await page.getByRole('button',{name:'Download draft JSON'}).count(),0)
  }
  await dismiss(width<1000?'tap':'click',true)
  if(control) assert.ok((await result.textContent()).startsWith(matches))
  await intact()
  await hold(match)
  await dismiss('Enter',true)
  await release()
  if(control){
    await page.waitForFunction(p=>document.querySelector('#comparison-result').textContent.startsWith(p),matches)
    return
  }
  assert.equal(await result.textContent(),prompt)
  assert.equal(await page.evaluate(()=>window.probe.writes),0)
  await intact()
  for(const silent of [false,true]){
    for(const [pending,retry,expected,fail] of [
      [match,wrong,review,false], [wrong,match,matches,false], ['{',match,matches,false],
      [match,staleFile,stale,false], [staleFile,match,matches,false],
      [match,staleFile,stale,true], [staleFile,'{',generic,true]
    ]){
      await hold(pending)
      await dismiss(silent?'Space':'Enter',silent)
      await choose(retry,expected)
      const message=await result.textContent()
      await release(fail)
      assert.equal(await page.evaluate(()=>window.probe.writes),0,'Late status mutation')
      assert.equal(await result.textContent(),message)
      await intact()
      assert.ok(await picker.evaluate(el=>{
        const top=document.querySelector('#nav').getBoundingClientRect().bottom
        const bottom=document.querySelector('#comparison-result').getBoundingClientRect().bottom
        return el.getBoundingClientRect().top>=top && bottom<=innerHeight
      }),'Picker or result obscured')
    }
  }
  assert.equal(await page.evaluate(()=>window.probe.cancels),16)
}
