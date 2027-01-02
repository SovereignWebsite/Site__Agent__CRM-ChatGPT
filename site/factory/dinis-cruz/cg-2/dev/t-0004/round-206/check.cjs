// Browser setup follows Tool's browser-tasks-board.cjs. All traffic is intercepted.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const [tool,adapter,original,candidate]=process.argv.slice(2,6).map(x=>path.resolve(x))
const {go,settle}=require(path.join(tool,'crm/tests/lib/go.cjs'))
const {fakeVaultService}=require(path.join(tool,'crm/tests/lib/fake-vault-service.cjs'))
const load=name=>import(pathToFileURL(path.join(adapter,name+'.mjs')))
const base='https://copy.invalid/'
const now='2027-01-02T12:00:00Z'

async function pair(root,bad,valid){
  const {example,encode}=await load('example')
  const {reviewCopy}=await load('review-copy')
  const {verifyRead}=await load('verify-read')
  const input=example(root,'waiting')
  const {path:target,datasetId,snapshot}=input.current
  const other=root+'/tasks/t-0043.json'
  for(const [file,date] of [[target,valid],[other,bad]])
    snapshot.files[file]=encode({...JSON.parse(snapshot.files[file]),next_step_due:date})
  input.origin.recordText=snapshot.files[target]
  const review=await reviewCopy(input)
  const saved=review.saveCopy(input,review.preview)
  assert.equal(saved.state,'Pending verification')
  assert.equal(saved.files[other],snapshot.files[other])
  const files=structuredClone(saved.files)
  const verify=()=>verifyRead({
    list:async()=>Object.keys(files).map(path=>({path})),readText:async name=>files[name]
  },{path:target,datasetId,recordRevision:'v2'},saved.check,saved.reviewedPaths,saved.reviewedManifest,saved.reviewedOthers)
  files[other]=encode({...JSON.parse(files[other]),next_step_due:valid})
  assert.deepEqual(await verify(),{state:'neighbour-changed',path:other})
  files[other]=saved.files[other]
  const receipt=await verify()
  assert.equal(receipt.report.entries,1)
  assert.equal(receipt.report.recordedStage,'waiting')
  assert.equal(receipt.total,2)
  return files
}

async function run(browser,site,width,files,action="rename"){
  const token='synthetic-practice'
  const service=fakeVaultService({tokens:[token]})
  const ctx=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block'})
  const errors=[]
  try{
    await ctx.route('**/*',async route=>{
      const url=new URL(route.request().url())
      if(url.origin!==new URL(base).origin) return route.abort()
      const file=path.resolve(site,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
      if(!file.startsWith(site+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())
        return route.fulfill({status:404})
      return route.fulfill({path:file,...(/\.m?js$/.test(file)?{contentType:'text/javascript'}:{})})
    })
    await service.attach(ctx)
    await ctx.addInitScript(()=>{
      localStorage.setItem('crm.passkey','AAAA')
      localStorage.setItem('crm.name','Sample')
      Object.defineProperty(navigator,'credentials',{configurable:true,value:{
        get:async()=>({}),create:async()=>({rawId:new Uint8Array([1])})}})
    })
    const p=await ctx.newPage()
    p.setDefaultTimeout(9000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.clock.setFixedTime(new Date(now))
    await go(p,base+'#/me')
    await p.fill('#li-name','Sample')
    await p.click('#login [type=submit]')
    await p.waitForSelector('img.qr')
    const vid=await p.evaluate(async({token,files,now})=>{
      const V=await import('./vault.js'),M=await import('./crm.mjs'),ME=await import('./me.js'),K=await import('./pki.js')
      const identity=await K.existingIdentity()
      const seed=M.newVaultFiles({owner:'Sample',at:now,name:'Copy',owner_fp:identity.bundle.signing_fingerprint})
      const manifest=seed.find(f=>f.path==='manifest.json')
      manifest.text=JSON.stringify({...JSON.parse(manifest.text),...JSON.parse(files['manifest.json'])})
      for(const [path,text] of Object.entries(files)) if(path!=='manifest.json') seed.push({path,text})
      const {key}=await V.createCrmVault(token,seed,{name:'Copy'})
      await ME.addVault(key,'Copy','crm',{created:true})
      await K.keep(identity,'token:sg-send',token)
      return key.split(':').pop()
    },{token,files,now})
    await go(p,base+'#/me')
    const select='[data-openv="'+vid+'"]'
    await settle(p,select)
    await p.click(select)
    await p.locator('main h1',{hasText:'Welcome'}).waitFor()
    await go(p,base+'#/tasks')
    await settle(p,'.kb')
    const links=p.locator('.kb-title')
    const fixed=site===candidate
    const other=Object.keys(files).find(f=>f.endsWith('/t-0043.json'))
    const target=other.replace('0043','0042')
    const source=JSON.parse(files[other])
    const valid=JSON.parse(files[target]).next_step_due
    assert.deepEqual(await links.allTextContents(),['Offer two pilot dates','Check agenda'])
    assert.equal(await links.first().getAttribute('href'),'#/task/t-0042')
    assert.equal(await p.locator('.kb-due').first().innerText(),valid==='2027-01-02'?'Due 2 Jan':'Overdue · 1 Jan')
    const badLink=links.nth(1)
    assert.equal(await badLink.getAttribute('href'),'#/task/t-0043')
    assert.match(await p.locator('#kb-next-t-0043').innerText(),/Check due date/)
    await badLink.focus()
    await p.keyboard.press('Enter')
    const facts=p.locator('main dl.facts')
    await facts.waitFor()
    const shown=await facts.innerText()
    assert.equal(await p.locator('main h1').innerText(),source.title)
    if(fixed) assert.match(shown,/Check due date/)
    else {
      assert.doesNotMatch(shown,/Check due date/)
      assert.match(shown,source.next_step_due==='2025-02-29'?/due 1 Mar 2025/:/due 1 Jan 1\)/)
    }
    await p.click('#t-edit-box summary')
    assert.equal(await p.inputValue('#te-due'),'')
    if(fixed){
      assert.equal(await p.getAttribute('#te-due','aria-describedby'),'te-due-note')
      assert.match(await p.innerText('#te-due-note'),/keep the stored value/)
    }
    if(action==='rename') await p.fill('#te-title','Revised agenda')
    else await p.fill('#te-due','2028-02-29')
    await p.click('#t-edit [type=submit]')
    await p.locator('#pending').waitFor()
    assert.equal(await p.locator('#pending code').first().textContent(),other)
    const draft=JSON.parse(await p.locator('#pending pre').textContent())
    const last=draft.history.at(-1)
    assert.deepEqual(last.fields,fixed?(action==='rename'?['title']:['next_step_due']):['title','next_step_due'])
    if(fixed){
      const change=action==='rename'?{title:'Revised agenda'}:{next_step_due:'2028-02-29'}
      assert.deepEqual(draft,{...source,...change,updated_at:now,history:[...source.history,last]})
      await p.click('#w-go')
    }else{
      for(const field of ['next_step_due','x_evidence','x_flags']) assert.ok(!Object.hasOwn(draft,field))
      await p.click('#w-cancel')
    }
    await p.locator('#pending').waitFor({state:'detached'})
    const back=await p.evaluate(async({vid,target,other})=>{
      const V=await import('./vault.js'),ME=await import('./me.js')
      const files=await V.readAll(await V.openVault(await ME.vaultKey(vid)))
      return [files[target],files[other]]
    },{vid,target,other})
    assert.equal(back[0],files[target])
    if(fixed){
      assert.deepEqual(JSON.parse(back[1]),draft)
      await go(p,base+'#/tasks')
      await settle(p,'.kb')
      const note=await p.locator('#kb-next-t-0043').innerText()
      assert.ok(note.includes(action==='rename'?'Check due date':'Due 29 Feb 2028'))
      assert.equal(await p.locator('.kb-title').nth(1).innerText(),draft.title)
    }
    else assert.equal(back[1],files[other])
    assert.deepEqual(errors,[])
    console.log('PASS',other,width,source.next_step_due,valid,fixed?action+' verified in memory':'unsafe preview reproduced and cancelled')
  }finally{await ctx.close()}
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
  try{
    const root=process.argv[6]
    assert.ok(['crm','board'].includes(root))
    for(const bad of ['2025-02-29','0000-01-01'])
    for(const valid of ['2027-01-02','2027-01-01']){
      const files=await pair(root,bad,valid)
      for(const width of [390,760,1366]){
        await run(browser,original,width,files)
        await run(browser,candidate,width,files)
      }
      await run(browser,candidate,390,files,'correct')
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
