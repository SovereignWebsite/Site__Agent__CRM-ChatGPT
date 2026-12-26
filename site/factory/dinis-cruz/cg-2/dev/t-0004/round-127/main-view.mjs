// Read-only browser check. Accept synthetic snapshots from the local runner only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import host from './host.cjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const read=p=>readFileSync('main/'+p,'utf8')
const loader=read('loader/index.html')
const css=read('crm-ui/app.css'), js=read('crm-ui/app.js')
const site='https://vault-app.test/'

export async function checkMain(snapshot,seed,step) {
  const {path,other}=seed
  const {files}=snapshot
  const record=JSON.parse(files[path])
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
  const failures=[]
  try {
    for(const [width,base] of [[390,'subvaults/crm-ui/'],[1366,'crm-ui-fallback/']]){
      const ui={[base+'app.css']:css,[base+'app.js']:js}
      const page=await browser.newPage({viewport:{width,height:844},offline:true})
      page.setDefaultTimeout(5000)
      page.on('pageerror',()=>failures.push('page error'))
      await page.route('**/*',route=>{
        const url=route.request().url()
        if(url===site || url===site+'app') return route.fulfill({contentType:'text/html',
          body:url===site?'<style>body{margin:0}</style><iframe src="/app" style="border:none;width:100%;height:820px"></iframe>':loader})
        failures.push('unexpected request')
        return route.abort()
      })
      // Install the existing Tool test host before adding fault injection.
      function faults(id){
        window.sg.app.vaultId=id
        const read=window.sg.vfs.readText
        const list=window.sg.vfs.list
        window.sg.vfs.list=async prefix=>{
          const items=await list(prefix)
          return window.emptyBoard?items.filter(item=>!item.path.includes('/tasks/')):items
        }
        window.failedPaths=[]
        window.sg.vfs.readText=async p=>{
          if(window.failedPaths.includes(p)) throw Error('Synthetic task read failure')
          return read(p)
        }
      }
      await page.addInitScript({content:'('+host.toString()+')('+JSON.stringify([files,ui,true])+');('+faults.toString()+')('+JSON.stringify(snapshot.id)+');'})
      await page.goto(site)
      const app=page.frame({url:site+'app'})
      await page.waitForFunction(()=>window.__ready>0)
      assert.equal(await app.evaluate(()=>window.__crmUiFrom),base)
      const rows=app.locator('details[data-path]')
      const status=app.locator('#task-status')
      const complete='2 open tasks in the listed files.'
      async function checkRows(){
        assert.equal(await status.innerText(),complete)
        assert.equal(await rows.count(),2)
        for(const key of [path,other]){
          const task=JSON.parse(files[key])
          const row=app.locator('details[data-path="'+key+'"]')
          assert.equal(await row.locator('summary').innerText(),task.title)
          await row.locator('summary').press('Enter')
          const text=await row.innerText()
          for(const value of [task.owner,task.stage,task.next_step,key]) assert.ok(text.includes(value))
        }
      }
      await checkRows()
      if(step==='evidence committed'){
        for(const failed of [[other],[path,other],[]]){
          await app.evaluate(paths=>{window.failedPaths=paths},failed)
          const refresh=app.getByRole('button',{name:'Refresh tasks'})
          const old=await status.elementHandle()
          await refresh.press('Enter')
          await app.waitForFunction(el=>!el.isConnected,old)
          if(failed.length){
            assert.match(await status.innerText(),/^Task total unavailable/)
            assert.equal(await rows.count(),0)
            assert.ok(await refresh.evaluate(b=>b===document.activeElement))
          }else {
            assert.equal(await app.evaluate(()=>document.activeElement.closest('details')?.dataset.path),other)
            await checkRows()
          }
        }
      }
      if(step==='initial'){
        for(const empty of [true,false]){
          await app.evaluate(value=>{window.emptyBoard=value},empty)
          const old=await status.elementHandle()
          await app.getByRole('button',{name:'Refresh tasks'}).press('Enter')
          await app.waitForFunction(el=>!el.isConnected,old)
          if(empty){
            assert.equal(await status.innerText(),'0 open tasks in the listed files.')
            assert.equal(await rows.count(),0)
          }else await checkRows()
        }
      }
      await app.locator('#nav [data-view="files"]').press('Enter')
      await app.getByLabel('Filter files').fill(path)
      await app.getByRole('button',{name:path,exact:true}).press('Enter')
      const shown=JSON.parse(await app.locator('main pre').innerText())
      assert.deepEqual(shown,record)
      assert.ok((await app.evaluate(()=>window.__lists)).every(p=>p===''))
      assert.deepEqual(failures,[])
      await page.close()
    }
    console.log('Main CRM | '+path.split('/')[0]+' | '+step+' | linked and fallback passed')
  } finally {await browser.close()}
}
