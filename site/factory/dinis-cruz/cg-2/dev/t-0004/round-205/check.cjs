const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const [baseline,year,ordered]=process.argv.slice(2)
const host=require(path.join(baseline,'host.cjs'))
const load=(dir,file)=>import(pathToFileURL(path.join(dir,file+'.mjs')))
const read=(dir,file)=>fs.readFileSync(path.join(dir,'vov',file),'utf8')
const now=Date.parse('2027-01-02T12:00:00Z')
const today='2027-01-02'
const yesterday='2027-01-01'
const zero='0000-01-01'
const impossible='2025-02-29'

async function main(){
  const {example,encode}=await load(baseline,'round-203/example')
  const {reviewCopy}=await load(baseline,'round-203/review-copy')
  const {verifyRead}=await load(baseline,'round-203/verify-read')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  const errors=[]
  const first={baseline:[0,0],year:[0,0],ordered:[0,0]}
  let checks=0
  try{
    for(const root of ['crm','board']) for(const valid of [today,yesterday]) for(const bad of [zero,impossible]){
      const input=example(root,'waiting')
      const {path:target,datasetId,snapshot}=input.current
      const other=root+'/tasks/t-0043.json'
      for(const [file,day] of [[target,valid],[other,bad]]){
        snapshot.files[file]=encode({...JSON.parse(snapshot.files[file]),next_step_due:day})
      }
      input.origin.recordText=snapshot.files[target]
      const review=await reviewCopy(input)
      const saved=review.saveCopy(input,review.preview)
      assert.equal(saved.state,'Pending verification')
      assert.equal(saved.files[other],snapshot.files[other])
      const data=structuredClone(saved.files)
      const verify=()=>verifyRead({
        list:async()=>Object.keys(data).map(path=>({path})),
        readText:async name=>data[name]
      },{path:target,datasetId,recordRevision:'v2'},saved.check,saved.reviewedPaths,saved.reviewedManifest,saved.reviewedOthers)
      data[other]=encode({...JSON.parse(data[other]),next_step_due:'2030-01-01'})
      assert.deepEqual(await verify(),{state:'neighbour-changed',path:other})
      data[other]=saved.files[other]
      const receipt=await verify()
      assert.equal(receipt.report.recordedStage,'waiting')
      assert.equal(receipt.report.entries,1)
      assert.equal(receipt.total,2)
      for(const [mode,dir] of Object.entries({baseline,year,ordered})){
        const crm=await load(dir,'crm/model/crm')
        const rows=crm.taskBoard(crm.readVault(data),now)
        const realFirst=mode==='ordered'||(valid===yesterday && (mode==='year'||bad===impossible))
        const expected=realFirst?target:other
        assert.deepEqual(rows.map(t=>t.stage),['waiting','waiting'])
        assert.equal(rows[0].id,path.basename(expected,'.json'))
        for(const row of rows){
          const real=row.id==='t-0042'
          assert.equal(row.next_step_due,real?valid:bad)
          assert.equal(row.overdue,real?valid===yesterday:mode==='baseline' && bad===zero)
        }
        for(const [width,height] of [[390,844],[1366,780]])
        for(const source of ['subvaults/crm-ui/','crm-ui-fallback/']){
          const page=await browser.newPage({viewport:{width,height}})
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
          await page.getByRole('button',{name:'Refresh tasks',exact:true}).focus()
          await page.keyboard.press('Tab')
          await page.keyboard.press('Tab')
          await page.keyboard.press('Enter')
          const opened=page.locator('.task-list details[open]')
          const selected=await opened.getAttribute('data-path')
          assert.equal(selected,expected)
          assert.ok((await opened.innerText()).includes(expected))
          assert.equal(await page.evaluate(()=>window.__crmUiFrom),source)
          const badge=file=>page.locator('.task-list details[data-path="'+file+'"] summary .badge')
          assert.equal(await badge(other).innerText(),'Check due date')
          assert.equal(await badge(other).getAttribute('datetime'),null)
          assert.equal(await badge(target).innerText(),(valid===today?'Due ':'Overdue · ')+valid)
          assert.equal(await badge(target).getAttribute('datetime'),valid)
          if(selected===target) first[mode][valid===today?0:1]++
          checks++
          await page.close()
        }
      }
      assert.deepEqual(saved.files,data)
      console.log('PASS',root,valid,bad,'changed neighbour blocked, restored once, 12 keyboard opens')
    }
    assert.deepEqual(errors,[])
    assert.equal(checks,96)
    assert.deepEqual(first,{baseline:[0,8],year:[0,16],ordered:[16,16]})
    console.log('PASS',checks,'opens. Valid first [today, overdue] out of 16 each',first)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
