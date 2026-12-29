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
    const modes=trial?[0,4,13,14,15,96,'ArrowDown','leave','replace']:[4,13,15,96,'ArrowDown']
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
      const leave=mode==='leave', replace=mode==='replace'
      const by=leave || replace?4:mode
      if(by==='ArrowDown') await page.keyboard.press('ArrowDown')
      else if(by) await page.evaluate(d=>scrollBy(0,d),by)
      // Let keyboard scrolling finish and match the delay in Design's replay.
      await page.waitForTimeout(300)
      await settle(page)
      const prior=await read()
      const moved=prior.scroll-tall.scroll
      if(by==='ArrowDown') assert.ok(moved>0)
      else assert.equal(moved,by)
      await resize({width,height:height-48})
      const low=await read()
      const gap=height-48-low.boxes[12].bottom
      const drift=low.scroll-prior.scroll
      if(trial){
        if(by) assert.equal(drift,0,'height change overrode the reader')
        else assert.ok(Math.abs(gap-10)<=1)
        if(by===96) assert.equal(low.first,14)
        if(by===4 || by===13) assert.ok(gap<0 && low.first===0)
      }
      if(leave) await page.keyboard.press('Escape')
      if(replace) await list.evaluate(n=>{
        const copy=n.cloneNode(true)
        n.replaceWith(copy)
        copy.focus({preventScroll:true})
      })
      await settle(page)
      const gaps=[]
      for(const size of [{width:683,height:390},{width,height}]){
        await resize(size)
        const m=await read()
        assert.ok(m.fits)
        assert.equal(await list.ariaSnapshot(),before)
        const distance=size.height-m.boxes[12].bottom
        gaps.push(Math.round(distance))
        if(leave){
          assert.ok(await title.evaluate(n=>document.activeElement===n &&
            n.getBoundingClientRect().top>=document.querySelector('#nav').getBoundingClientRect().bottom &&
            n.getBoundingClientRect().top<innerHeight))
        }else{
          assert.ok(m.active)
          if(replace) assert.equal(m.first,1)
          else if(low.first) assert.equal(m.first,low.first)
          else if(trial) assert.ok(Math.abs(distance-10)<=1,JSON.stringify({mode,width,distance}))
        }
      }
      if(leave){
        await page.keyboard.press('Tab')
        await settle(page)
        const reset=await read()
        assert.ok(reset.active && reset.first===1)
      }else if(!replace) assert.equal(await page.evaluate(()=>window.focusMoves),moves)
      console.log(trial?'trial':'control',root,base,width,mode,moved,drift,Math.round(gap),low.first,...gaps)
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
    assert.equal(count,trial?72:40)
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
