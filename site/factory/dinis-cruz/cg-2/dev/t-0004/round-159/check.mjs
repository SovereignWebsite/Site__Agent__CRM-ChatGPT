import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(pathToFileURL('check.mjs'))('playwright')
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const phone={width:320,height:568}
const settle=page=>page.evaluate(()=>new Promise(done=>
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))))
async function check(trial,width,height,size,linked){
  const page=await browser.newPage({viewport:{width,height},offline:true,hasTouch:true})
  const file=pathToFileURL(trial?'long-resize-1.html':'long-title-1.html').href
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url()!==file) errors.push('unexpected request')})
  page.setDefaultTimeout(9000)
  try{
    await page.goto(file)
    if(size!==15) await page.addStyleTag({content:
      `.task-list summary{font-size:${size}px!important;line-height:1.5!important}
       .task-list summary .badge{font-size:${size*0.8}px!important;line-height:1.5!important}`})
    const title=page.locator('details[data-path$="t-0042.json"] summary')
    const refresh=page.getByRole('button',{name:'Refresh tasks'})
    await title.press('Enter')
    // Going straight to 6 only changes evidence. Visiting 5 first also
    // exercises the longer owner ID removal notice on the next read.
    if(linked){
      await page.selectOption('#change','5')
      await refresh.press('Enter')
      await title.press('Enter')
    }
    await page.selectOption('#change','6')
    await refresh.press('Enter')
    await title.waitFor()
    await settle(page)
    const state=()=>title.evaluate(n=>{
      const nav=document.querySelector('#nav').getBoundingClientRect().bottom
      const box=n.getBoundingClientRect(),badge=n.querySelector('.badge').getBoundingClientRect()
      return {active:n===document.activeElement,top:box.top,clear:box.top-nav,
        room:innerHeight-box.bottom,oversize:box.height>innerHeight-nav-16,
        badge:badge.top>=nav && badge.bottom<=innerHeight+1,
        y:scrollY, fits:document.documentElement.scrollWidth<=innerWidth}
    })
    assert.ok((await state()).active)
    const ax=await page.context().newCDPSession(page)
    const notice=async()=>{
      const {nodes}=await ax.send('Accessibility.getFullAXTree')
      const n=nodes.find(n=>n.name?.value?.includes('Offer two pilot dates') &&
        n.properties?.some(p=>p.name==='focused'&&p.value.value))
      assert.ok(n?.name.value.includes('References changed'))
      assert.equal(n.name.value.includes('Owner ID removed'),linked)
      const pair=[n.name.value,n.description?.value]
      assert.doesNotMatch(pair.join(' '),/edition=|p01|p02/)
      return pair
    }
    const initial=await notice()
    await page.evaluate(()=>{
      window.focusEvents=0
      document.addEventListener('focusin',()=>window.focusEvents++)
    })
    const resize=async viewport=>{
      await page.setViewportSize(viewport)
      await settle(page)
      return state()
    }
    const m=await resize(phone)
    const status=m.top>=phone.height?'below':m.clear<0?'behind':'visible'
    console.log(trial?'trial':'control',linked?'5-6':'0-6',width,size,status,'top',Math.round(m.top),'oversized',m.oversize)
    assert.ok(m.active && m.fits)
    assert.deepEqual(await notice(),initial)
    const visible=box=>assert.ok(box.active && box.fits && box.clear>=5 &&
      (box.oversize?Math.abs(box.clear-8)<=1:box.room>=5),JSON.stringify(box))
    if(trial){
      visible(m)
      if(m.oversize){
        // Scroll down deliberately, then simulate a mobile toolbar receding.
        await title.evaluate(n=>n.querySelector('.badge').scrollIntoView({block:'center'}))
        await settle(page)
        const before=await state()
        assert.ok(before.active && before.badge && before.clear<0,JSON.stringify(before))
        const after=await resize({width:320,height:590})
        assert.ok(after.badge && after.active && Math.abs(before.y-after.y)<=1,'lost badge')
      }
      visible(await resize({width:683,height:390}))
      visible(await resize(phone))
      visible(await resize({width,height}))
      assert.deepEqual(await notice(),initial)
      assert.equal(await page.evaluate(()=>window.focusEvents),0)
      // Move focus before the scheduled frame. The old row must not scroll back.
      const drift=await page.evaluate(async()=>{
        const button=document.querySelector('.task-head button')
        dispatchEvent(new Event('resize'))
        button.focus({preventScroll:true})
        scrollTo(0,0)
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))
        return [document.activeElement===button,scrollY]
      })
      assert.deepEqual(drift,[true,0])
    }
    assert.deepEqual(errors,[])
    return status
  }finally{await page.close()}
}
try{
  for(const [trial,linked] of [[false,false],[true,false],[true,true]]){
    const counts={below:0,behind:0,visible:0}
    for(const [width,height] of [[390,844],[683,390],[1366,780]]){
      for(const size of [15,30,36]) counts[await check(trial,width,height,size,linked)]++
    }
    console.log(trial?'trial':'control',counts)
    if(trial) assert.equal(counts.visible,9)
  }
}finally{await browser.close()}
