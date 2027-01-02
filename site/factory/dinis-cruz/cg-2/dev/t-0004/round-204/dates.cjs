const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const [baseline,candidate]=process.argv.slice(2)
const host=require(path.join(baseline,'host.cjs'))
const load=(dir,file)=>import(pathToFileURL(path.join(dir,file+'.mjs')))
const read=(dir,file)=>fs.readFileSync(path.join(dir,'vov',file),'utf8')
const now=Date.parse('2027-01-02T12:00:00Z')
const days=['0000-01-01','0001-01-01','2024-02-29','2025-02-29','2026-04-31','2027-01-02','2028-02-29']
const overdue=new Set(['0001-01-01','2024-02-29'])
const invalid=new Set(['0000-01-01','2025-02-29','2026-04-31'])

async function main(){
  const {example,encode}=await load(baseline,'round-203/example')
  const {reviewCopy}=await load(baseline,'round-203/review-copy')
  const {verifyRead}=await load(baseline,'round-203/verify-read')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  let conflicts=0, checks=0
  const errors=[]
  try{
    for(const root of ['crm','board']) for(const day of days){
      const input=example(root,'done')
      const {path:target,datasetId,snapshot}=input.current
      const other=root+'/tasks/t-0043.json'
      const task=JSON.parse(snapshot.files[other])
      snapshot.files[other]=encode({...task,next_step_due:day})
      const review=await reviewCopy(input)
      const saved=review.saveCopy(input,review.preview)
      const data=structuredClone(saved.files)
      const verify=()=>verifyRead({
        list:async()=>Object.keys(data).map(path=>({path})),
        readText:async name=>data[name]
      },{path:target,datasetId,recordRevision:'v2'},saved.check,saved.reviewedPaths,saved.reviewedManifest,saved.reviewedOthers)
      data[other]=encode({...task,next_step_due:'2030-01-01'})
      assert.deepEqual(await verify(),{state:'neighbour-changed',path:other})
      data[other]=saved.files[other]
      const receipt=await verify()
      assert.equal(receipt.report.recordedStage,'done')
      assert.equal(receipt.report.entries,1)
      assert.equal(receipt.total,2)
      for(const dir of [baseline,candidate]){
        const crm=await load(dir,'crm/model/crm')
        const rows=crm.taskBoard(crm.readVault(data),now).filter(r=>r.open)
        assert.deepEqual(rows.map(r=>r.id),['t-0043'])
        assert.equal(rows[0].next_step_due,day)
        const mismatch=dir===baseline && day==='0000-01-01'
        assert.equal(rows[0].overdue,mismatch || overdue.has(day))
        assert.equal(Number.isNaN(crm.dueEnd(day)),invalid.has(day) && !mismatch)
        // dueEnd is shared. Check the same dates outside the task board too.
        const v={stages:[{id:'new',name:'New'}],orgs:[{id:'o1',name:'Sample'}],
          people:[],actions:[],outbox:[],links:[],threads:[],messages:[],drafts:[],
          leads:[{org:'o1',stage:'new',next_step_due:day}],
          onboarding:[{case:'sample',stage:crm.ONBOARDING_STAGES[0].id,
            since:'2026-12-01T00:00:00Z',next_step_due:day}]}
        assert.equal(crm.leadBoard(v,now)[0].overdue,rows[0].overdue)
        assert.equal(crm.hotList(v,now).rows[0].overdue,rows[0].overdue)
        for(const source of ['subvaults/crm-ui/','crm-ui-fallback/']){
          const page=await browser.newPage({viewport:{width:390,height:844}})
          page.setDefaultTimeout(6000)
          page.on('pageerror',e=>errors.push(e.message))
          await page.route('**/*',route=>{
            if(route.request().url()!=='https://copy.invalid/'){
              errors.push(route.request().resourceType())
              return route.abort()
            }
            return route.fulfill({contentType:'text/html',body:read(dir,'loader/index.html')})
          })
          const ui=Object.fromEntries(['app.js','app.css','version.json'].map(f=>[source+f,read(dir,'crm-ui/'+f)]))
          await page.clock.setFixedTime(new Date(now))
          await page.addInitScript(host,[data,ui,true])
          await page.goto('https://copy.invalid/')
          const badge=page.locator('.task-list summary .badge')
          const label=(await badge.innerText()).trim()
          assert.equal(await page.evaluate(()=>window.__crmUiFrom),source)
          assert.equal(await page.locator('.task-list details').getAttribute('data-path'),other)
          assert.equal(label,invalid.has(day)?'Check due date':(overdue.has(day)?'Overdue · ':'Due ')+day)
          assert.equal(await badge.getAttribute('datetime'),invalid.has(day)?null:day)
          if(rows[0].overdue!==label.startsWith('Overdue')) conflicts++
          checks++
          await page.close()
        }
      }
      assert.deepEqual(saved.files,data)
      console.log('PASS',root,day,'deadline change declined, original verified once, both models and UI sources')
    }
    assert.deepEqual(errors,[])
    assert.equal(checks,56)
    assert.equal(conflicts,4)
    console.log('PASS 56 views, four year-zero disagreements on baseline, none on candidate')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
