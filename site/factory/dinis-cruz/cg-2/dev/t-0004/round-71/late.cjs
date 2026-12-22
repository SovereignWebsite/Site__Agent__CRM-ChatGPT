// Chromium, synthetic SG host, no external traffic. Run only with trusted local builds.
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {createHash}=require('node:crypto')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const tasks=require('./retry-fixture.cjs')()
const pins={
  trial:['d93b6f18f225cf29','774fe5bfd3850a70','97cfee736e2e8216'],
  isolated:['2ce23f6000c14064','b9a62877a01996d1','97cfee736e2e8216'],
  held:['fc2ece198af76e94','51f880dd728540c2','e8dd0f7302a77c69'],
  stopped:['eeba574c4002c3e8', 'c0f3a9f303002199', 'e8dd0f7302a77c69'],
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
  const p=await browser.newPage({viewport:{width,height:width===320?568:width===390?844:900}})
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
        if(window.round===2&&(mode==='recover'||path.includes('0042')))throw Error('offline')
        return JSON.stringify(tasks[path])
      }
    },llm:{
      available:async()=>({ok:true}),models:async()=>[],
      chat:async({messages})=>{
        window.calls.push(JSON.stringify(messages))
        const n=window.calls.length
        if(n===4){
          await gate
          if(mode==='error')throw Error('offline')
        }
        const content=JSON.stringify(n===4&&mode==='repeat'?{...draft,args:{...draft.args,title:'Draft 3'}}:n%2?{...draft,args:{...draft.args,title:'Draft '+n}}:{answer:'Done '+n})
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
  await p.check('#ask-agent')
  const send=async title=>{
    await p.fill('#ask-q',title)
    await p.click('#ask-go')
  }
  const turns=p.locator('.ask-agent-turn')
  const confirm=i=>turns.nth(i).locator('.ask-confirm:enabled')
  const active=id=>p.waitForFunction(expected=>document.activeElement.id===expected,id)
  await send('Earlier draft')
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  await confirm(0).waitFor()
  await send('Current draft')
  await p.waitForFunction(()=>window.calls.length===4)
  const before=await confirm(1).count()
  await p.fill('#ask-q','UNSENT next question')
  assert.ok(await p.isHidden('#ask-latest'))
  const stop=['stop','refresh'].includes(mode)
  if(stop){
    await p.focus('#ask-stop')
    await p.keyboard.press('Enter')
  }
  const during=await confirm(1).count()
  const refresh=['refresh','changed','recover'].includes(mode)
  if(refresh){
    await p.keyboard.press('Escape')
    await p.click('.task-panel button')
    await p.waitForFunction(()=>document.querySelector('#task-status').textContent.includes('unavailable'))
    assert.equal(await p.locator('.task-list summary').count(),0)
    if(mode==='recover'){
      await p.click('.task-panel button')
      await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===3)
    }
    await p.click('#ask-toggle')
  }
  await p.evaluate(()=>window.release())
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  await active('ask-q')
  const after=await confirm(1).count()
  const earlier=await confirm(0).count()
  assert.equal(await p.inputValue('#ask-q'),'UNSENT next question')
  assert.equal(await p.evaluate(()=>window.calls.some(x=>x.includes('UNSENT'))),false)
  const answer=turns.nth(1).locator('.ask-text')
  const text=await answer.innerText()
  if(stop)assert.equal(text,'Stopped.')
  else if(mode==='error')assert.match(text,/No answer/)
  else if(mode==='repeat')assert.match(text,/same thing twice/)
  else assert.equal(text,'Done 4')
  await p.keyboard.press('Tab')
  await p.keyboard.press('Tab')
  await active('ask-latest')
  const rect=await p.locator('#ask-latest').boundingBox()
  await p.keyboard.press('Enter')
  const focused=await answer.evaluate(el=>{
    const r=el.getBoundingClientRect(),style=getComputedStyle(el)
    return document.activeElement===el && r.top>=0 && r.bottom<=innerHeight &&
      style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=3
  })
  const baseline=build==='stopped'||build==='trial'
  assert.equal(before,Number(baseline))
  assert.equal(during,Number(baseline))
  assert.equal(after,Number(!refresh&&(baseline||mode==='finish')))
  assert.ok(focused)
  assert.ok(rect.height>=44 && rect.y>=0 && rect.y+rect.height<=p.viewportSize().height)
  if(!baseline)assert.ok(!(await turns.nth(1).innerText()).includes('waits for you to confirm'))
  assert.equal(await p.evaluate(()=>window.calls.length),4)
  assert.equal(earlier,refresh?0:1)
  assert.equal(await p.locator('.ask-copy').count(),0)
  if(after){
    await confirm(1).click()
    const copy=await turns.nth(1).locator('.ask-copy').innerText()
    assert.match(copy,/Draft 3/)
    assert.match(copy,/org-task0002\.json/)
  }
  if(earlier){
    await confirm(0).click()
    assert.match(await turns.nth(0).locator('.ask-copy').innerText(),/org-task0001\.json/)
  }
  await p.keyboard.press('Escape')
  await active('ask-toggle')
  if(refresh&&mode!=='recover'){
    await p.click('.task-panel button')
    await p.waitForFunction(()=>document.querySelectorAll('.task-list summary').length===3)
  }
  await p.click('#ask-toggle')
  assert.equal(await p.inputValue('#ask-q'),'UNSENT next question')
  await send('Fresh request')
  await p.waitForSelector('#ask-stop',{state:'hidden'})
  await confirm(2).click()
  const fresh=await turns.nth(2).locator('.ask-copy').innerText()
  assert.match(fresh,/Draft 5/)
  assert.doesNotMatch(fresh,/org-task0001\.json/)
  assert.equal(await p.evaluate(()=>window.calls.length),6)
  const id=fresh.match(/org-task\d+\.json/)[0]
  console.log(build,width,linked?'linked':'direct',mode,before,during,after,earlier,rect.y,id,'PASS')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
  try{
    for(const build of (process.argv.length>2?process.argv.slice(2):['trial','isolated']))
      for(const width of [320,390,1366])for(const linked of [false,true])
        for(const mode of ['stop','error','repeat','refresh','changed','recover','finish'])await session(browser,build,width,linked,mode)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
