    const item=list.locator('li').nth(11)
    const position=async()=>{
      await item.evaluate(n=>scrollBy(0,Math.round(n.getBoundingClientRect().top-
        document.querySelector('#nav').getBoundingClientRect().bottom-10)))
      await settle(page)
    }
    const visible=async()=>{
      await settle(page)
      assert.equal(await list.ariaSnapshot(),before)
      assert.ok(await list.evaluate(n=>document.activeElement===n))
      return item.evaluate(n=>{
        const box=n.getBoundingClientRect()
        return box.top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
               box.bottom<=innerHeight
      })
    }
    await position()
    assert.ok(await visible(),'reference 12 must start in view')
    await page.setViewportSize({width,height:height-24})
    assert.ok(await visible(),'height change lost reference 12')
    const landscape={width:683,height:390}
    await page.setViewportSize(landscape)
    const out=await visible()
    await page.setViewportSize(phone)
    const back=await visible()
    console.log(trial?'trial':'control',root,base,width,out,back)
    if(trial){
      assert.ok(out && back)
      // No wait for a paint between consecutive resizes.
      for(const size of [landscape,{width:390,height:844},phone,landscape])
        await page.setViewportSize(size)
      assert.ok(await visible(),'rapid resizes lost reference 12')
      assert.equal(await page.evaluate(()=>window.focusMoves),0)
      // Queue a resize and change the target before the next frame.
      for(const action of ['move','replace']){
        await position()
        const stable=await list.evaluate(async(n,action)=>{
          dispatchEvent(new Event('resize'))
          const title=n.closest('details').querySelector('summary')
          const next=action==='move'?title:n.cloneNode(true)
          if(action==='replace') n.replaceWith(next)
          next.focus({preventScroll:true})
          scrollTo(0,0)
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
          return document.activeElement===next && scrollY===0
        },action)
        assert.ok(stable,action+' ran stale resize callback')
        if(action==='move') await page.keyboard.press('Tab')
        await settle(page)
      }
      await page.setViewportSize(phone)
      await settle(page)
      assert.ok(await list.evaluate(n=>n===document.activeElement &&
        n.firstElementChild.getBoundingClientRect().top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
        n.firstElementChild.getBoundingClientRect().bottom<=innerHeight),'replacement inherited position')
    }
    await page.keyboard.press('Escape')
    await settle(page)
    assert.ok(await title.evaluate(n=>n===document.activeElement))
    await page.reload()
    await title.waitFor()
    assert.equal(await page.evaluate(p=>sg.vfs.readText(p),path),text)
    assert.deepEqual(errors,[])
    return Number(out && back)
  }finally{await page.close()}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const tmp=mkdtempSync('./rotation-test-')
try{
  for(const trial of [false,true]){
    let kept=0
    for(const root of ['crm','board']) for(const base of [linked,fallback])
      for(const [width,height] of [[320,568],[390,844],[1366,780]])
        kept+=await check(browser,tmp,trial,root,base,true,width,height)
    console.log(trial?'trial':'control','round trips',kept,'of 12')
    if(trial) assert.equal(kept,12)
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
