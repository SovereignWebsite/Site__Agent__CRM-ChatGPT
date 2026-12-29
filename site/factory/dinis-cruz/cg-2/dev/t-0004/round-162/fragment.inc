    const resize=async size=>{
      await page.setViewportSize(size)
      await settle(page)
    }
    const read=()=>list.evaluate(n=>{
      const edge=document.querySelector('#nav').getBoundingClientRect().bottom
      const boxes=Array.from(n.children,x=>x.getBoundingClientRect())
      return {edge,active:n===document.activeElement,scroll:scrollY,
        top:boxes[11].top,bottom:boxes[11].bottom,next:boxes[12].top,
        first:boxes.findIndex(b=>b.top>=edge && b.bottom<=innerHeight)+1,
        fits:document.documentElement.scrollWidth<=innerWidth}
    })
    const results=[]
    for(const mode of ['middle','start','sliver','whole']){
      await resize({width,height})
      await list.evaluate((n,mode)=>{
        const box=n.children[11].getBoundingClientRect()
        const edge=document.querySelector('#nav').getBoundingClientRect().bottom
        const next=n.children[12].getBoundingClientRect()
        const shift={
          middle:box.top-edge+110, start:box.top-edge-10,
          sliver:box.bottom-innerHeight+8, whole:next.bottom-innerHeight+2
        }[mode]
        scrollBy(0,Math.round(shift))
      },mode)
      await settle(page)
      const initial=await read()
      assert.equal(initial.first,mode==='whole'?13:0,JSON.stringify({mode,initial}))
      if(mode==='sliver') assert.ok(Math.abs(height-initial.bottom-8)<=1)
      if(mode==='middle'){
        assert.ok(Math.abs(initial.top-initial.edge+110)<=1 && initial.bottom>height)
        await resize({width,height:height-24})
        assert.ok(Math.abs((await read()).scroll-initial.scroll)<=1)
      }
      const target=mode==='whole'?'next':'top'
      const positions=[]
      for(const size of [{width:683,height:390},phone]){
        await resize(size)
        const m=await read()
        assert.ok(m.active && m.fits)
        assert.equal(await list.ariaSnapshot(),before)
        positions.push(Math.round(m[target]))
        if(trial){
          assert.ok(Math.abs(m[target]-m.edge-10)<=2,JSON.stringify({mode,size,m}))
          if(target==='next') assert.equal(m.first,13)
          else assert.ok(m.bottom>size.height)
        }
      }
      console.log(trial?'trial':'control',root,base,width,mode,...positions)
      results.push(positions[0]<390 && positions[1]<568)
    }
    assert.equal(await page.evaluate(()=>window.focusMoves),0)
    await page.keyboard.press('Escape')
    await settle(page)
    assert.ok(await title.evaluate(n=>n===document.activeElement))
    await page.reload()
    await title.waitFor()
    assert.equal(await page.evaluate(p=>sg.vfs.readText(p),path),text)
    assert.deepEqual(errors,[])
    return results
  }finally{await page.close()}
}
const browser=await chromium.launch(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})
const tmp=mkdtempSync('./fragment-test-')
try{
  for(const trial of [false,true]){
    const kept=[0,0,0,0]
    for(const root of ['crm','board']) for(const base of [linked,fallback])
      for(const [width,height] of [[320,568],[390,844]]){
        const results=await check(browser,tmp,trial,root,base,true,width,height)
        results.forEach((ok,i)=>kept[i]+=Number(ok))
      }
    console.log(trial?'trial':'control','middle, start, sliver, whole',kept)
    if(trial) assert.deepEqual(kept,[8,8,8,8])
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
