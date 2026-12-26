// Extend only the four generated synthetic phone exercises. No vault input.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {splitFixture} from './split-fixture.mjs'

function setup(path){
  const control=document.querySelector('#exercise-toggle')
  const result=document.querySelector('#exercise-result')
  const {vfs,ui}=window.sg
  const {readText}=vfs, {preview}=ui
  let failed=false, attempts=0
  control.onclick=async()=>{
    control.disabled=true
    failed=!failed
    attempts=0
    vfs.readText=failed?async p=>{
      if(p===path) throw Error('Synthetic read failure')
      return readText(p)
    }:readText
    ui.preview=failed?async p=>{
      if(p!==path) return preview(p)
      attempts++
      if(attempts===1) throw Error('Synthetic preview failure')
      if(attempts===2) return {ok:false}
      result.textContent='Simulated preview succeeded. Restore reads to check the record.'
      return {ok:true,path:p,type:'text',bytes:new TextEncoder().encode(await readText(p)).length}
    }:preview
    await start()
    control.textContent=failed?'Restore reads':'Simulate failed read'
    result.textContent=failed?'The file is still listed. Try to open it three times.':'Reads restored. Open the file again.'
    control.disabled=false
    control.focus()
  }
}

mkdirSync('exercise')
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try{
  for(const root of ['crm','board']) for(const revision of ['r2','r3']){
    const {path}=splitFixture(root)
    const file=root+'-'+revision+'.html'
    const html=readFileSync('phone/'+file,'utf8')
    assert.ok(html.includes('Offline practice · '+root+' · '+revision))
    assert.ok(html.includes("default-src 'none'"))
    assert.equal(html.split('</body>').length,2)
    const panel=`<section style="padding:1rem" aria-label="Offline exercise">
    <p>Open t-0042 in All files. Simulate a failed read, then use Back.</p>
    <button type="button" id="exercise-toggle">Simulate failed read</button>
    <p role="status" id="exercise-result"></p>
    </section><script>(${setup.toString()})(${JSON.stringify(path)})</script>`
    writeFileSync('exercise/'+file,html.replace('</body>',()=>panel+'</body>'),{flag:'wx'})
    const url=pathToFileURL('exercise/'+file).href
    const page=await browser.newPage({viewport:{width:390,height:844},offline:true,hasTouch:true,isMobile:true})
    const errors=[]
    page.on('request',r=>{if(r.url()!==url) errors.push('Unexpected request')})
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(8000)
    await page.goto(url)
    const task=page.getByRole('button',{name:path,exact:true})
    const toggle=page.locator('#exercise-toggle')
    const source=page.locator('main pre')
    await page.locator('#nav [data-view="files"]').tap()
    await page.getByLabel('Filter files').fill('  T-0042 ')
    await task.tap()
    const original=JSON.parse(await source.innerText())
    assert.equal(original.x_evidence.revision,revision)
    await toggle.tap()
    await page.getByRole('button',{name:'Restore reads'}).waitFor()
    assert.equal(await source.count(),0)
    await page.locator('main .crumbs button').tap()
    for(const expected of [1,1,0]){
      await task.tap()
      assert.equal(await page.locator('main [role=alert]').count(),expected)
      assert.equal(await source.count(),0)
      assert.ok(await task.evaluate(el=>el===document.activeElement))
    }
    assert.match(await page.locator('#exercise-result').innerText(),/^Simulated preview succeeded/)
    await toggle.tap()
    await page.getByRole('button',{name:'Simulate failed read'}).waitFor()
    await task.tap()
    assert.deepEqual(JSON.parse(await source.innerText()),original)
    assert.deepEqual(errors,[])
    console.log(file,'passed rejection, negative reply, retry and restored read')
    await page.close()
  }
} finally {await browser.close()}
