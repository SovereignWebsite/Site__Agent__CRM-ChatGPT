// Package the actual direct viewer with a read-only, synthetic host for local practice.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {copy} from './copies.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const viewer=readFileSync('trial/vov/crm-ui/index.html','utf8')
const {files,path,other}=copy()
const fixture=JSON.stringify({files,path,other}).replaceAll('<','\\u003c')
const host=`<script>
(() => {
  const {files,path,other}=${fixture}
  const manifest={'manifest.json':JSON.stringify({schema:'crm.vault/1',name:'Title practice',synthetic:true,layout:'board/1'})}
  let step=0
  let data
  const steps=['Initial read','Same evidence','Revised evidence','One read fails','Both reads fail','Recovered','Empty listing','Restored']
  document.addEventListener('click',event=>{
    if(event.target.closest('.task-head button'))step=Math.min(step+1,steps.length-1)
  },true)
  Object.defineProperty(window,'sg',{value:{app:{context:'app',vaultId:'alpha001',writable:false},vfs:{
    async list(){
      data=step===6?manifest:{...manifest,...files}
      if(step===2)data[path]=data[path].replace('r2','r3')
      const name=steps[step], next=steps[step+1]
      document.querySelector('#practice').textContent='Practice · '+name+(next?' · Next refresh — '+next:' · Reload to restart')
      return Object.keys(data).map(path=>({path,name:path.split('/').pop(),type:'file'}))
    },
    async readText(key){
      if((step===3 && key===other)||(step===4 && key in files))throw Error('Practice interruption')
      return data[key]
    }
  }}})
})()
</script>`
assert.ok(viewer.includes('<body>'))
const html=viewer.replace('<body>',()=>'<body><div id="practice" style="padding:8px;overflow-wrap:anywhere"></div>'+host)
writeFileSync('practice.html',html,{flag:'wx'})
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
try {
  const page=await browser.newPage({viewport:{width:320,height:568}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL('practice.html').href
  await page.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await page.goto(url)
  const summary=page.locator('details[data-path="'+path+'"] summary')
  const prompt=summary.locator('.review-hint')
  for(const [i,expected] of ['r2','r2','r3','failed','failed','r2','empty','r2'].entries()){
    if(i)await page.locator('.task-head button').press('Enter')
    const status=page.locator('#task-status')
    if(expected==='failed'||expected==='empty'){
      assert.match(await status.innerText(),expected==='empty'?/^0 open/:/^Task total unavailable/)
      assert.equal(await page.locator('.title-trial,.review-hint').count(),0)
      continue
    }
    await summary.waitFor()
    assert.equal(await prompt.count(),[1,2,5].includes(i)?1:0)
    await summary.press('Enter')
    const field=page.getByLabel('Proposed title')
    await field.waitFor()
    assert.equal(await field.inputValue(),'')
    assert.equal(await page.locator('.title-trial strong').innerText(),'Evidence revision '+expected)
    await field.fill('Check dates')
    await page.getByRole('button',{name:'Preview title'}).press('Enter')
    assert.match(await page.locator('.title-trial [role=status]').innerText(),/Check dates/)
  }
  assert.deepEqual(errors,[])
  console.log('Practice passed all eight steps')
} finally {await browser.close()}
