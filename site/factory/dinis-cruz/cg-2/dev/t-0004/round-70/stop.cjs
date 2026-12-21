// Chromium, synthetic SG host, no external traffic. Run only with trusted local builds.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const tasks=require('./retry-fixture.cjs')()
const pins={
  trial:['97a4cf75192ea316','b61761597c6c2499','578b82dc9cf9fdba'],
  stopped:['73621384ab82d4e3','12728f494718a3ea','1d987fdc10f21c34'],
  greeting:['916b431675f41e16','4ae91d63b9366a8f','578b82dc9cf9fdba'],
  limited:['4b9865b81d1d7e5d','2334ccc2e707453d','1d987fdc10f21c34'],
}
function read(path,sha){
  const s=readFileSync(path,'utf8')
  assert.equal(createHash('sha256').update(s).digest('hex').slice(0,16),sha)
  return s
}
async function session(browser,build,width,linked,mode){
  const root=build+'/vov/',ui=root+'crm-ui/'
  const [html,script,style]=pins[build]
  const path=linked?root+'loader/index.html':ui+'index.html'
  read(path,linked?'0409f435dba4d16d':html)
  const url=pathToFileURL(path).href
  const p=await browser.newPage({viewport:{width,height:width===390?844:900}})
  p.setDefaultTimeout(5000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>r.request().url()===url?r.continue():r.abort())
  await p.addInitScript(({tasks,js,css,mode})=>{
    const gate=new Promise(resolve=>{window.release=resolve})
    const draft={tool:'draft_board_item',args:{title:'Check dates',owner:'Dev',next_step:'Choose dates'},why:'Test'}
    window.calls=[]
    window.round=0
    window.sg={app:{writable:false},vfs:{
      list:async()=>{
        window.round++
        if(window.round===3)tasks['crm/tasks/org-task0001.json']={...tasks['crm/tasks/t-0042.json'],id:'org-task0001'}
        return ['manifest.json',...Object.keys(tasks)].map(path=>({path}))
      },
      readText:async path=>{
        if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true,confidential:false,layout:'board/1'})
        if(window.round===2&&path.includes('0042'))throw Error('offline')
        return JSON.stringify(tasks[path])
      }
    },llm:{
      available:async()=>({ok:true}),models:async()=>[],
      chat:async({messages})=>{
        window.calls.push(JSON.stringify(messages))
        const n=window.calls.length
        if(n===1)await gate
        const first=mode==='plain'?'Late plain answer':mode==='hello'?JSON.stringify({tool:'crm_summary',args:{},why:'Test'}):JSON.stringify(draft)
        const content=n===1?first:window.recovering&&n===window.recovering+1?JSON.stringify(draft):'{"answer":"Done"}'
        return {content,cost:{value:0.01,source:'host'}}
      }
    },
    loadCss:async path=>{
      if(path!=='subvaults/crm-ui/app.css')throw Error(path)
      const el=document.createElement('style');el.textContent=css;document.head.append(el)
    },
    loadJs:async path=>{
      if(path!=='subvaults/crm-ui/app.js')throw Error(path)
      const el=document.createElement('script');el.textContent=js;document.body.append(el)
    }}
  },{tasks,mode,js:read(ui+'app.js',script),css:read(ui+'app.css',style)})
  await p.goto(url)
  await p.waitForSelector('.task-list summary')
  if(linked)assert.equal(await p.evaluate(()=>window.__crmUiFrom),'subvaults/crm-ui/')
  await p.click('#ask-toggle')
  if(mode==='hello')await p.click('#ask-hello')
  else{
    if(mode!=='plain')await p.check('#ask-agent')
    await p.fill('#ask-q','First request')
    await p.click('#ask-go')
  }
  await p.waitForFunction(()=>window.calls.length===1)
  await p.fill('#ask-q','UNSENT next question')
  await p.focus('#ask-stop')
  await p.keyboard.press('Enter')
  if(['stopped','trial'].includes(build))assert.match(await p.innerText('.ask-form'),/Stopping/)
  if(mode==='refresh'){
    await p.keyboard.press('Escape')
    await p.click('.task-panel button')
    await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
    assert.equal(await p.locator('.task-list summary').count(),0)
    await p.click('#ask-toggle')
  }
  assert.ok(await p.isDisabled('#ask-go'))
  await p.evaluate(()=>window.release())
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  const result=await p.evaluate(()=>({
    requests:window.calls.length,proposals:document.querySelectorAll('.ask-confirm').length,
    stopped:document.querySelector('.ask-text').textContent==='Stopped.'
  }))
  console.log(build,width,linked?'linked':'direct',mode,JSON.stringify(result))
  assert.equal(await p.inputValue('#ask-q'),'UNSENT next question')
  assert.equal(await p.evaluate(()=>window.calls.some(x=>x.includes('UNSENT'))),false)
  assert.equal(await p.locator('.ask-copy').count(),0)
  const fixed=['stopped','trial'].includes(build)
  assert.deepEqual(result,{
    requests:fixed||mode==='plain'?1:2,
    proposals:!fixed&&mode==='agent'?1:0,stopped:fixed
  })
  if(fixed){
    assert.match(await p.innerText('#ask-total'),/\$0\.01/)
    if(mode==='refresh'){
      await p.keyboard.press('Escape')
      await p.click('.task-panel button')
      await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===3)
      await p.click('#ask-toggle')
    }
    await p.check('#ask-agent')
    await p.evaluate(()=>{window.recovering=window.calls.length})
    await p.fill('#ask-q','New explicit draft request')
    await p.click('#ask-go')
    await p.click('.ask-confirm')
    const copy=await p.innerText('.ask-copy')
    assert.ok(copy.includes(mode==='refresh'?'org-task0002.json':'org-task0001.json'))
    assert.equal(await p.evaluate(()=>window.calls[1].includes('First request')),false)
  }
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
  try{
    for(const build of (process.argv.length>2?process.argv.slice(2):Object.keys(pins)))
      for(const width of [390,1366])for(const linked of [false,true])
        for(const mode of ['plain','hello','agent','refresh'])await session(browser,build,width,linked,mode)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
