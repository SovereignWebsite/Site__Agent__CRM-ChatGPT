// Only the known round 142 synthetic board exercises are accepted.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const inputs={
  "dev": "102ab8955322076efe13c2267104c7b913f67da2760d98e78919218030533f6a",
  "focus-fallback": "7d23c93433bc84aaffae45a91828dbd1f47189f2593c5c9ab0b495bd8368ac7d",
  "dev-fallback": "805e9d6a8b34aef176a751196e60f815ddb2ee61cc3eb46ebe373721c5ee3a54",
  "focus": "538a5ec5f0df5609f7fd8784f2bc3968d4fbde7ba2d0d0eb725a2b529fed4500"
}
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
function verified(file,hash){
  const data=readFileSync(file)
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,file)
  return data.toString()
}
// Use only the reviewed SG/App snapshot. Keep all file reads synthetic.
const lines=verified('app-shell.js','33ddaa5c30eec7c3156f55ef25d7fd1a2fb975c551eeb960a7bdc5408674f2bd').split('\n')
const block=(first,last)=>lines.slice(first-1,last).join('\n')
const bridge=lines.slice(3345,3361).concat(lines[3496]).map(l=>l.trim()).filter(l=>l.startsWith("'")).map(l=>l.slice(1,l.lastIndexOf("'")))
const preview=bridge.pop()
const install='(()=>{'+bridge.join('')+'window.sg.ui.preview=({'+preview+'}).preview})()'
const methods=block(2972,3041)+',\n'+block(3043,3050)
function shell(trial){
  let handler=block(4371,4392)
  if(trial){
    // A disposable counterfactual. The marker is a test result only.
    handler=handler.replace('var pvBytes =','const turn=++self.turn; var pvBytes =')
      .replace('var kind =','if(turn!==self.turn){cmdReply(true,{superseded:true});return;} var kind =')
  }
  return `(()=>{
    const frame=document.querySelector('iframe')
    const reads=window.reads=[], replies=window.replies=[]
    const AppPermissions={isFloor:()=>false}
    const self={turn:0, _resolvePath:(_,p)=>p, _can:(_,p)=>/^work\\/[01]\\/t-0042\\.json$/.test(p),
      _mounts:{resolve:()=>true}, _emitBridgeCall(){},
      _handleVfsViv:(_,opts)=>new Promise((resolve,reject)=>reads.push({path:opts.path,resolve,reject})),
      ${methods}
    }
    window.addEventListener('message',e=>{
      if(e.source!==frame.contentWindow || e.data?.__sgCmdType!=='ui') return
      const uiAct=e.data.action
      function cmdReply(ok,result,err){
        replies.push({ok,result})
        e.source.postMessage({__sgCmdReply:e.data.__sgCmdId,ok,result,err},'*')
      }
      ${handler}
    })
  })()`
}
const args=process.argv.slice(2)
const slow=args[0]==='--hold'
if(slow) args.shift()
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,trial,mode){
  assert.ok(Object.hasOwn(inputs,copy))
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width:390,height:844}})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>errors.push('unexpected request'))
  try{
    await page.setContent('<iframe style="width:100%;height:760px"></iframe>')
    await page.evaluate(shell(trial))
    await page.evaluate(html=>{document.querySelector('iframe').srcdoc=html},html)
    const frame=page.frames()[1]
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    await frame.evaluate(install)
    const session=await page.context().newCDPSession(page)
    const contexts=[]
    session.on('Runtime.executionContextCreated',({context})=>contexts.push(context))
    await session.send('Runtime.enable')
    const {frameTree}=await session.send('Page.getFrameTree')
    const child=frameTree.childFrames[0].frame.id
    const context=contexts.find(c=>c.auxData?.isDefault && c.auxData.frameId===child)
    const {result}=await session.send('Runtime.evaluate',{expression:'window',contextId:context.id})
    const count=async()=>{
      const {listeners}=await session.send('DOMDebugger.getEventListeners',{objectId:result.objectId,depth:0})
      return listeners.filter(l=>l.type==='message').length
    }
    const base=await count()
    const path=i=>'work/'+i+'/t-0042.json'
    const row=i=>frame.locator('button[data-file-path="'+path(i)+'"]')
    const overlay=page.locator('#sg-host-preview')
    async function open(i,n){
      await row(i).press('Enter')
      await page.waitForFunction(n=>window.reads.length===n,n)
      assert.equal(await page.evaluate(()=>window.reads.at(-1).path),path(i))
      assert.equal(await count(),base+n)
    }
    async function complete(i,label,n){
      await page.evaluate(([i,label])=>{
        const r=window.reads[i]
        if(label) r.resolve(new TextEncoder().encode(label).buffer)
        else r.reject(Error('hidden fixture detail'))
      },[i,label])
      await page.waitForFunction(n=>window.replies.length===n,n)
      await frame.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      assert.equal(await count(),base+2-n)
    }
    const latestFailed=mode==='latest-failed'
    const same=mode==='retry'||mode==='reject'||latestFailed
    await open(0,1)
    await open(same?0:1,2)
    await complete(1,latestFailed?null:'second',1)
    if(latestFailed){
      assert.equal(await overlay.count(),0)
      assert.equal(await frame.locator('main [role=alert]').textContent(),'File 1 of 32. Preview failed. Activate again to retry.')
    }else{
      assert.equal(await overlay.locator('pre').textContent(),'second')
    }
    const dismiss=mode==='dismiss'
    if(dismiss) await overlay.getByRole('button',{name:'Close preview'}).click()
    if(slow){
      await page.waitForTimeout(35000)
      assert.equal(await count(),base+1)
      assert.equal(await page.evaluate(()=>window.replies.length),1)
    }
    assert.equal(await overlay.count(),dismiss||latestFailed?0:1)
    const reject=mode==='reject'
    await complete(0,reject?null:'first',2)
    const expected=reject?'second':trial?(dismiss||latestFailed?'closed':'second'):'first'
    const actual=await overlay.count()?await overlay.locator('pre').textContent():'closed'
    assert.equal(actual,expected)
    assert.equal(await frame.locator('main [role=alert]').count(),latestFailed?1:0)
    const last=await page.evaluate(()=>window.replies.at(-1))
    assert.equal(last.ok,!reject)
    assert.equal(!!last.result?.superseded,trial&&!reject)
    assert.deepEqual(errors,[])
    console.log('PASS',copy,trial?'trial':'source',mode,slow?'35s':'immediate',actual)
  }finally{await page.close()}
}
try{
  for(const copy of args.length?args:Object.keys(inputs))
    for(const trial of [false,true])
      for(const mode of slow?['dismiss']:['two-files','retry','dismiss','reject','latest-failed']) await run(copy,trial,mode)
}finally{await browser.close()}
