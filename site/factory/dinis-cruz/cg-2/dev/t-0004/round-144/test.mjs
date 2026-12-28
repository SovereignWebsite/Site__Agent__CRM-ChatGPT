import {rememberOpener,modalHost} from './focus.mjs'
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
function hostSource(mode){
  const modal=mode==='modal'
  const trial=mode!=='source'
  const overlay=modal?methods
    .replace("var wrap = document.createElement('div')","var wrap = document.createElement('dialog')")
    .replace('position:fixed;','margin:0;padding:0;border:0;max-width:none;max-height:none;width:100%;height:100%;position:fixed;')
    .replace('document.addEventListener(\'keydown\', onKey);', "wrap.addEventListener('cancel',ev=>{ev.preventDefault();self._closeHostPreview()});")
    :methods
  let handler=block(4371,4392)
  if(trial){
    // A disposable counterfactual. The marker is a test result only.
    handler=handler.replace('var pvBytes =','const turn=++self.turn; var pvBytes =')
      .replace('var kind =','if(turn!==self.turn){cmdReply(true,{superseded:true});return;} var kind =')
  }
  if(modal) handler=handler
    .replace('if(turn!==self.turn)', 'if(!request.alive())return; if(turn!==self.turn)')
    .replace('cmdReply(true, { ok: true','request.show(turn); cmdReply(true, { ok: true')
  return `(()=>{
    const frame=document.querySelector('iframe')
    const reads=window.reads=[], replies=window.replies=[]
    const AppPermissions={isFloor:()=>false}
    const self={turn:0, _resolvePath:(_,p)=>p, _can:(_,p)=>/^work\\/[01]\\/t-0042\\.json$/.test(p),
      _mounts:{resolve:()=>true}, _emitBridgeCall(){},
      _handleVfsViv:(_,opts)=>new Promise((resolve,reject)=>reads.push({path:opts.path,resolve,reject})),
      ${overlay}
    }
    const capture=${modal?'('+modalHost.toString()+')(frame,self)':'()=>null'}
    window.addEventListener('message',e=>{
      if(e.source!==frame.contentWindow || e.data?.__sgCmdType!=='ui') return
      const request=capture(e), uiAct=e.data.action
      reads.lastId=e.data.__sgCmdId
      function cmdReply(ok,result,err){
        if(request && !request.alive())return
        replies.push({ok,result})
        e.source.postMessage({__sgCmdReply:e.data.__sgCmdId,ok,result,err},'*')
      }
      ${handler}
    })
  })()`
}
const childSource=install
  .replace('function _sgCmd','const remember=('+rememberOpener.toString()+')();function _sgCmd')
  .replace('payload.__sgCmdId=id;', 'const forget=remember(id,payload.path);payload.__sgCmdId=id;')
  .replace('if(e.data.ok)', 'if(!e.data.ok || e.data.result?.superseded)forget();if(e.data.ok)')

const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
async function run(copy,width,height,mode,test){
  const html=verified('round142/'+copy+'/exercise/board-r3.html',inputs[copy])
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.setDefaultTimeout(4500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',()=>errors.push('unexpected request'))
  const modal=mode==='modal'
  const press=key=>page.keyboard.press(key)
  const tick=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  const overlay=page.locator('#sg-host-preview')
  const close=overlay.getByRole('button',{name:'Close preview'})
  const path=i=>'work/'+i+'/t-0042.json'
  try{
    await page.setContent('<style>body{margin:0}iframe{width:100vw;height:100vh;border:0}</style><iframe></iframe>')
    const frame=page.frames()[1]
    await page.evaluate(html=>{document.querySelector('iframe').srcdoc=html},html)
    await frame.locator('#nav [data-view=files]').press('Enter')
    await frame.locator('#file-filter').fill('work/')
    await frame.evaluate(modal?childSource:install)
    await page.evaluate(hostSource(mode))
    const active=()=>frame.evaluate(()=>document.activeElement.dataset.filePath||document.activeElement.id)
    const focus=async i=>{
      assert.equal(await active(),path(i))
      assert.ok(await frame.evaluate(()=>document.hasFocus()))
    }
    const wait=n=>page.waitForFunction(n=>window.reads.length===n,n)
    const finish=async i=>{
      await page.evaluate(i=>window.reads[i].resolve(new TextEncoder().encode('read '+i).buffer),i)
      await tick()
    }
    const retry=test==='retry'
    await frame.locator('button[data-file-path="'+path(0)+'"]').press('Enter')
    await wait(1)
    const firstId=await page.evaluate(()=>reads.lastId)
    if(!retry) await press('Tab')
    await focus(retry?0:1)
    await press('Enter')
    await wait(2)
    assert.notEqual(await page.evaluate(()=>reads.lastId),firstId)
    if(test==='pending-navigation'||test==='replace-frame'){
      await page.evaluate(replace=>{
        const old=document.querySelector('iframe')
        const target=replace?document.createElement('iframe'):old
        if(replace)old.replaceWith(target)
        target.srcdoc='<button autofocus id="fresh">New document</button>'
      },test==='replace-frame')
      const next=page.frameLocator('iframe').locator('#fresh')
      await next.waitFor()
      await next.focus()
      await finish(1)
      await finish(0)
      assert.equal(await overlay.count(),0)
      assert.equal(await page.evaluate(()=>replies.length),0)
      assert.ok(await next.evaluate(el=>document.hasFocus() && document.activeElement===el))
    }else{
      if(test==='moved') await press('Tab')
      if(test==='filter'||test==='refilter'){
        await frame.locator('#file-filter').focus()
        if(test==='refilter') await frame.locator('#file-filter').fill('work/0/')
      }
      await finish(1)
      assert.equal(await overlay.locator('pre').textContent(),'read 1')
      if(!modal){
        await focus(1)
        await press('Escape')
        assert.equal(await overlay.count(),1)
        await press('Tab')
        await focus(10)
        await close.focus()
        await press('Escape')
        await tick()
        assert.equal(await overlay.count(),0)
        await finish(0)
        assert.equal(await overlay.count(),mode==='source'?1:0)
      }else{
        assert.ok(await close.evaluate(el=>el===document.activeElement && el.closest(':modal')!==null))
        if(test==='tab'){
          for(const key of ['Tab','Tab','Shift+Tab','Shift+Tab']){
            await press(key)
            assert.ok(!await frame.evaluate(()=>document.hasFocus()))
            assert.equal(await overlay.count(),1)
          }
          // Native Tab can also visit browser chrome. Return to the only in-page control.
          await close.focus()
        }
        if(test==='open-navigation'){
          await page.evaluate(()=>{document.querySelector('iframe').srcdoc='<input id="fresh">'})
          const next=page.frameLocator('iframe').locator('#fresh')
          await next.waitFor()
          await overlay.waitFor({state:'detached'})
          await next.focus()
          await finish(0)
          assert.ok(await next.evaluate(el=>document.hasFocus() && document.activeElement===el))
        }else{
          if(test==='removed'||test==='rebuilt'){
            await frame.evaluate(rebuild=>{
              const filter=document.querySelector('#file-filter')
              filter.value=rebuild?'WORK/':'work/0/'
              filter.dispatchEvent(new Event('input'))
            },test==='rebuilt')
          }
          // A deliberately stale dismissal must not consume the current opener.
          await page.evaluate(id=>document.querySelector('iframe').contentWindow.postMessage({previewDismissed:id},'*'),firstId)
          await tick()
          assert.ok(await close.evaluate(el=>el===document.activeElement))
          if(test==='click') await close.click()
          else await press('Escape')
          await overlay.waitFor({state:'detached'})
          await tick()
          if(test==='removed'||test==='rebuilt'){
            assert.equal(await active(),'file-filter')
            assert.ok(await frame.evaluate(()=>document.hasFocus()))
          }else if(['moved','filter','refilter'].includes(test)){
            assert.equal(await active(),test==='moved'?path(10):'file-filter')
            assert.ok(await frame.evaluate(()=>document.hasFocus()))
          }else await focus(retry?0:1)
          const before=await active()
          await finish(0)
          assert.equal(await active(),before)
          assert.equal(await frame.locator('main [role=alert]').count(),0)
          assert.equal(await page.evaluate(()=>replies.at(-1).result.superseded),true)
        }
        assert.equal(await overlay.count(),0)
      }
    }
    assert.deepEqual(errors,[])
    console.log(modal?'PASS':'REPRO',copy,width,mode,test)
  }catch(err){
    console.error(copy,width,mode,test,errors)
    throw err
  }finally{await page.close()}
}
const args=process.argv.slice(2)
try{
  for(const copy of args.length?args:Object.keys(inputs)){
    assert.ok(Object.hasOwn(inputs,copy))
    for(const size of [[390,844],[320,568],[1366,780]]){
      for(const mode of ['source','ordered']) await run(copy,...size,mode,'escape')
      for(const test of ['escape','tab','click','retry','removed','rebuilt','moved','filter','refilter','pending-navigation','replace-frame','open-navigation'])
        await run(copy,...size,'modal',test)
    }
  }
}finally{await browser.close()}
