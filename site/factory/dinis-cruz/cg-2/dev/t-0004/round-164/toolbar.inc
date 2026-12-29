    const resize=async size=>{
      await page.setViewportSize(size)
      await settle(page)
    }
    const read=()=>list.evaluate(n=>{
      const edge=document.querySelector('#nav').getBoundingClientRect().bottom
      const boxes=Array.from(n.children,x=>{
        const {top,bottom}=x.getBoundingClientRect()
        return {top,bottom}
      })
      return {edge,boxes,scroll:scrollY,active:n===document.activeElement,
        first:boxes.findIndex(b=>b.top>=edge && b.bottom<=innerHeight)+1,
        fits:document.documentElement.scrollWidth<=innerWidth}
    })
    const modes=trial && width===390?
      ['still','small','forward','focus','replace']:['still']
    for(const mode of modes){
      await resize({width,height})
      await list.evaluate(n=>scrollBy(0,Math.round(
        n.children[12].getBoundingClientRect().bottom-innerHeight+8)))
      await settle(page)
      const initial=await read()
      assert.ok(Math.abs(initial.boxes[12].bottom-height+8)<=1)
      assert.equal(initial.first,0)
      const moves=await page.evaluate(()=>window.focusMoves)
      await resize({width,height:height-24})
      assert.ok(Math.abs((await read()).boxes[12].bottom-height+34)<=1)
      await resize({width,height})
      const tall=await read()
      assert.equal(tall.first,width===390?14:0)
      if(mode==='small' || mode==='forward'){
        const by=mode==='small'?4:96
        await page.evaluate(d=>scrollBy(0,d),by)
        await settle(page)
        const scrolled=await read()
        assert.equal(scrolled.scroll,tall.scroll+by)
        assert.equal(scrolled.first,14)
      }
      if(mode==='focus' || mode==='replace'){
        await list.evaluate((n,mode)=>{
          if(mode==='focus'){
            n.closest('details').querySelector('summary').focus({preventScroll:true})
          }else{
            const copy=n.cloneNode(true)
            n.replaceWith(copy)
            copy.focus({preventScroll:true})
          }
        },mode)
        await settle(page)
      }
      const prior=await read()
      await resize({width,height:height-48})
      const low=await read()
      const gap=height-48-low.boxes[12].bottom
      if(mode==='still' && trial) assert.ok(Math.abs(gap-10)<=1)
      if(!['still','focus'].includes(mode)) assert.equal(low.scroll,prior.scroll,mode+' restored a stale ending')
      if(mode==='focus'){
        // The title resize handler should bring the newly focused title into view.
        assert.ok(await title.evaluate(n=>document.activeElement===n &&
          n.getBoundingClientRect().top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
          n.getBoundingClientRect().top<innerHeight))
        await page.keyboard.press('Tab')
        await settle(page)
      }
      if(mode==='small') assert.ok(gap<0 && low.first===0)
      if(mode==='forward') assert.equal(low.first,14)
      const gaps=[]
      for(const size of [{width:683,height:390},{width,height}]){
        await resize(size)
        const m=await read()
        assert.ok(m.active && m.fits)
        assert.equal(await list.ariaSnapshot(),before)
        const distance=size.height-m.boxes[12].bottom
        gaps.push(Math.round(distance))
        if(trial && mode==='still') assert.ok(Math.abs(distance-10)<=1)
        if(mode==='forward') assert.equal(m.first,14)
        if(mode==='small') assert.ok(Math.abs(m.boxes[12].top-m.edge-10)<=2)
        if(mode==='replace' || mode==='focus') assert.equal(m.first,1)
      }
      if(!['focus','replace'].includes(mode))
        assert.equal(await page.evaluate(()=>window.focusMoves),moves)
      console.log(trial?'trial':'control',root,base,width,mode,Math.round(gap),...gaps)
    }
    await page.keyboard.press('Escape')
    await settle(page)
    assert.ok(await title.evaluate(n=>n===document.activeElement))
    await page.reload()
    await title.waitFor()
    assert.equal(await page.evaluate(p=>sg.vfs.readText(p),path),text)
    assert.deepEqual(errors,[])
    return modes.length
  }finally{await page.close()}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const tmp=mkdtempSync('./toolbar-test-')
try{
  for(const trial of [false,true]){
    let count=0
    for(const root of ['crm','board']) for(const base of [linked,fallback])
      for(const [width,height] of [[390,844],[320,568]])
        count+=await check(browser,tmp,trial,root,base,'pair',width,height)
    console.log(trial?'trial':'control','positions',count)
    assert.equal(count,trial?24:8)
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
