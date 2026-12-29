import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
const {chromium}=createRequire(pathToFileURL('check.mjs'))('playwright')
const linked='subvaults/crm-ui/', fallback='crm-ui-fallback/'
const phone={width:320,height:568}
const source='crm/tasks/t-0042.json'

// Only vary the synthetic host arguments of the two generated samples.
// Keep the embedded viewer and its two loader branches intact.
function sample(trial,root,base,long){
  const html=readFileSync(trial?'long-evidence-1.html':'long-resize-1.html','utf8')
  const prefix='})([{"manifest.json":', suffix=']);(function scenario(path)'
  assert.equal(html.split(prefix).length,2)
  assert.equal(html.split(suffix).length,2)
  const start=html.indexOf(prefix)+3,end=html.indexOf(suffix)+1
  const [files,ui,flag]=JSON.parse(html.slice(start,end))
  const manifest=JSON.parse(files['manifest.json'])
  assert.equal(manifest.synthetic,true)
  if(long){
    const record=JSON.parse(files[source])
    for(let i=4;i<=24;i++) record.refs.push('https://example.org/review/'+i)
    files[source]=JSON.stringify(record,null,2)+'\n'
  }
  if(root==='board'){
    files['manifest.json']=JSON.stringify({...manifest,layout:'board/1'})
    for(const p of Object.keys(files).filter(k=>k.startsWith('crm/tasks/'))){
      files[p.replace(/^crm/,root)]=files[p]
      delete files[p]
    }
  }
  const path=source.replace(/^crm/,root)
  const screens=Object.fromEntries(Object.entries(ui).map(([k,v])=>[k.replace(linked,base),v]))
  const json=JSON.stringify([files,screens,flag]).replaceAll('<','\\u003c')
  const tail=html.slice(end).replace(JSON.stringify(source),JSON.stringify(path))
  return {html:html.slice(0,start)+json+tail,path,text:files[path]}
}
if(process.argv[2]==='--sample'){
  writeFileSync('evidence-24.html',sample(true,'board',fallback,true).html,{flag:'wx'})
  process.exit(0)
}
const settle=page=>page.evaluate(()=>new Promise(done=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function check(browser,tmp,trial,root,base,long,width,height){
  const {html,path,text}=sample(trial,root,base,long)
  const file=tmp+'/practice.html'
  writeFileSync(file,html)
  const url=pathToFileURL(file).href
  const page=await browser.newPage({viewport:{width,height},offline:true})
  const errors=[]
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==url)errors.push('unexpected request')})
  try{
    await page.goto(url)
    const row=page.locator('details[data-path="'+path+'"]')
    const title=row.locator('summary'),list=row.getByRole('list',{name:'Evidence'})
    const refresh=page.getByRole('button',{name:'Refresh tasks'})
    await title.press('Enter')
    assert.equal(await page.evaluate(()=>window.__crmUiFrom),base)
    for(const v of ['5','6']){
      await page.selectOption('#change',v)
      await refresh.press('Enter')
      await title.press('Enter')
    }
    await page.keyboard.press('Tab')
    await settle(page)
    const before=await list.ariaSnapshot()
    assert.doesNotMatch(before,/edition=|part-THREE|p01|p02/)
    assert.equal(await list.locator('li').count(),long?24:3)
    await list.evaluate(n=>{
      if(document.activeElement!==n) throw Error('focus did not reach list')
      window.focusMoves=0
      document.addEventListener('focusin',()=>window.focusMoves++)
    })
    const measure=()=>list.evaluate(n=>{
      const nav=document.querySelector('#nav').getBoundingClientRect().bottom
      const box=n.getBoundingClientRect(), first=n.firstElementChild.getBoundingClientRect()
      return {active:document.activeElement===n,top:box.top,clear:box.top-nav,
        first:innerHeight-first.bottom,room:innerHeight-box.bottom,y:scrollY,
        fits:document.documentElement.scrollWidth<=innerWidth}
    })
    const resize=async viewport=>{
      await page.setViewportSize(viewport)
      await settle(page)
      return measure()
    }
    const m=await resize(phone)
    assert.ok(m.active && m.fits)
    assert.equal(await list.ariaSnapshot(),before)
    const verdict=m.top>=phone.height?'below':m.clear<0?'behind':'visible'
    console.log(trial?'trial':'control',root,base,width,long?24:3,verdict,Math.round(m.top))
    if(trial){
      assert.ok(m.clear>=5 && m.first>=0,JSON.stringify(m))
      if(!long) assert.ok(m.room>=0)
      else{
        assert.ok(m.room<0)
        // Keep the reader at reference 12 when only browser chrome changes.
        const middle=list.locator('li').nth(11)
        await middle.evaluate(n=>n.scrollIntoView({block:'center'}))
        await settle(page)
        const scrolled=await measure()
        assert.ok(scrolled.clear<0 && scrolled.room<0)
        for(const h of [590,540,568]){
          const current=await resize({width:320,height:h})
          assert.ok(current.active && Math.abs(current.y-scrolled.y)<=1)
          assert.ok(await middle.evaluate(n=>{
            const b=n.getBoundingClientRect()
            return b.top>=document.querySelector('#nav').getBoundingClientRect().bottom && b.bottom<=innerHeight
          }))
        }
      }
      assert.equal(await page.evaluate(()=>window.focusMoves),0)
    }
    await page.keyboard.press('Escape')
    await settle(page)
    assert.ok(await title.evaluate(n=>document.activeElement===n &&
      n.getBoundingClientRect().top>=document.querySelector('#nav').getBoundingClientRect().bottom))
    if(trial){
      for(const detach of [false,true]){
        await page.keyboard.press('Tab')
        const stayed=await list.evaluate(async(n,detach)=>{
          if(n!==document.activeElement) return false
          dispatchEvent(new Event('resize'))
          const title=n.closest('details').querySelector('summary')
          if(detach) n.remove()
          else title.focus({preventScroll:true})
          scrollTo(0,0)
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
          return scrollY===0 && (detach?!n.isConnected:document.activeElement===title)
        },detach)
        assert.ok(stayed,'stale callback moved the page')
      }
    }
    await page.reload()
    await title.waitFor()
    assert.equal(await page.evaluate(p=>sg.vfs.readText(p),path),text)
    assert.deepEqual(errors,[])
    return verdict
  }finally{await page.close()}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const tmp=mkdtempSync('./evidence-test-')
try{
  for(const [trial,long] of [[false,false],[true,false],[true,true]]){
    const counts={below:0,behind:0,visible:0}
    for(const root of ['crm','board']) for(const base of [linked,fallback])
      for(const [width,height] of [[390,844],[683,390],[1366,780]])
        counts[await check(browser,tmp,trial,root,base,long,width,height)]++
    console.log(trial?'trial':'control',long?24:3,counts)
    if(trial) assert.equal(counts.visible,12)
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
