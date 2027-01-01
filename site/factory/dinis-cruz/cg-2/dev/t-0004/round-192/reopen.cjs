const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const [tmp,copy]=process.argv.slice(2)
const mock=require(path.join(tmp,'host.cjs'))
const load=name=>import(pathToFileURL(path.join(copy,name+'.mjs')))
const read=name=>fs.readFileSync(path.join(tmp,'vov',name),'utf8')
const loader=read('loader/index.html')
const linked='subvaults/crm-ui/',fallback='crm-ui-fallback/'
const assets=base=>Object.fromEntries(['app.css','app.js','version.json'].map(name=>[base+name,read('crm-ui/'+name)]))

async function main(){
  const {example}=await load('example')
  const {reviewCopy}=await load('review-copy')
  const {verifyRead}=await load('verify-read')
  const crm=await load('crm')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  let count=0
  try{
    for(const root of ['crm','board']) for(const stage of ['waiting','done']){
      const input=example(root,stage)
      const {datasetId,path:source}=input.current
      const sibling=root+'/tasks/t-0043.json'
      const review=await reviewCopy(input)
      const saved=review.saveCopy(input,review.preview)
      assert.equal(saved.state,'Pending verification')
      const before=structuredClone(saved.files)
      // Reopen the exact JSON map after serialization. No planner or writer in the viewer.
      const data=JSON.parse(JSON.stringify(saved.files))
      const check=await verifyRead({
        list:async()=>Object.keys(data).map(path=>({path})),
        readText:async p=>data[p]
      },{datasetId,path:source,recordRevision:'v2'},saved.check,saved.reviewedPaths,saved.reviewedManifest)
      assert.equal(check.report.recordedStage,stage)
      assert.equal(check.report.entries,1)
      assert.equal(check.report.owner,'Design')
      assert.equal(check.report.next,'Confirm both dates')
      assert.equal(data[sibling],input.current.snapshot.files[sibling])
      assert.equal(check.total,2)
      assert.equal(check.layout.folder,root+'/tasks/')
      const board=crm.taskBoard(crm.readVault(data),0).filter(t=>t.open)
      assert.deepEqual(board.map(t=>t.id).sort(),stage==='done'?['t-0043']:['t-0042','t-0043'])
      for(const base of [linked,fallback]) for(const width of [390,1366]){
        const page=await browser.newPage({viewport:{width,height:780}})
        page.setDefaultTimeout(6000)
        page.on('pageerror',e=>errors.push(e.message))
        await page.route('**/*',route=>{
          if(route.request().url()!=='https://copy.invalid/') return route.abort()
          return route.fulfill({contentType:'text/html',body:loader})
        })
        const ui=base===linked?{...assets(linked),...assets(fallback)}:assets(fallback)
        await page.addInitScript(mock,[data,ui,true])
        await page.goto('https://copy.invalid/')
        const status=page.locator('#task-status')
        const rows=page.locator('.task-list details')
        const refresh=page.getByRole('button',{name:'Refresh tasks',exact:true})
        const total=board.length===1?'1 open task in the listed files.':'2 open tasks in the listed files.'
        async function expectStatus(text,n){
          await page.waitForFunction(expected=>document.querySelector('#task-status')?.textContent===expected,text)
          assert.equal(await rows.count(),n)
          assert.equal(await page.evaluate(()=>window.__crmUiFrom),base)
        }
        async function reload(failed=[],empty=false){
          await page.evaluate(([failed,empty])=>{window.failed=failed;window.empty=empty;window.reads=[]},[failed,empty])
          await refresh.focus()
          await page.keyboard.press('Enter')
          await page.waitForFunction(()=>document.querySelector('#task-status')?.textContent!=='Reading the vault again…' &&
            document.querySelector('.task-head button')?.disabled===false)
          const reads=await page.evaluate(()=>window.reads.filter(p=>p.includes('/tasks/')).sort())
          assert.deepEqual(reads,empty?[]:[source,sibling].sort())
        }
        await expectStatus(total,board.length)
        // Wrap only after the upstream mock and initial load have completed.
        await page.evaluate(()=>{
          const vfs=window.sg.vfs
          const {list,readText}=vfs
          window.failed=[]
          window.empty=false
          window.reads=[]
          vfs.list=async prefix=>window.empty?[]:list(prefix)
          vfs.readText=async name=>{
            window.reads.push(name)
            if(window.failed.includes(name)) throw new Error('Synthetic failed read')
            return readText(name)
          }
        })
        const selected=stage==='waiting'?source:sibling
        const summary=page.locator('details[data-path="'+selected+'"] summary')
        await summary.focus()
        await page.keyboard.press('Enter')
        const detail=await page.locator('details[open]').innerText()
        assert.ok(detail.includes(selected))
        if(stage==='waiting') assert.ok(detail.includes(check.report.owner) && detail.includes(check.report.next))
        for(const failed of [[source],[source,sibling]]){
          await reload(failed)
          const warning=await status.innerText()
          assert.match(warning,/^Task total unavailable/)
          assert.ok(warning.includes(failed.length===1?'One file needs review':'2 files need review'))
          assert.ok(await refresh.evaluate(el=>el===document.activeElement))
          assert.equal(await rows.count(),0)
        }
        await reload()
        await expectStatus(total,board.length)
        assert.ok(await summary.evaluate(el=>el===document.activeElement))
        await reload([],true)
        await expectStatus('0 open tasks in the listed files.',0)
        await reload()
        await expectStatus(total,board.length)
        await page.close()
        count++
      }
      assert.deepEqual(saved.files,before)
      assert.deepEqual(review.saveCopy(input,review.preview),{state:'Review expired'})
      console.log('PASS',root,stage,'linked and fallback at 390 and 1366')
    }
    assert.deepEqual(errors,[])
    assert.equal(count,16)
    console.log('PASS',count,'reopens with one and two failures, restored selection, empty control and recovery')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
