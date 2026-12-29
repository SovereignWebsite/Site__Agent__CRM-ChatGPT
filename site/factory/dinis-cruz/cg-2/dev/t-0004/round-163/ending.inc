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
    const modes=!trial?['end12']:width===1366?['desktop']:long==='pair'?
      ['end12','start13','end13','shrink13']:['end12','shrink12','middle','start12','whole','grow']
    for(const mode of modes){
      await resize({width,height})
      await list.evaluate((n,mode)=>{
        const edge=document.querySelector('#nav').getBoundingClientRect().bottom
        const a=n.children[11].getBoundingClientRect()
        const b=n.children[12].getBoundingClientRect()
        const shift={
          middle:a.top-edge+110,start12:a.top-edge-10,start13:b.top-edge-8,
          whole:b.bottom-innerHeight+2,end13:b.bottom-innerHeight+8,
          shrink13:b.bottom-innerHeight+8
        }[mode] ?? a.bottom-innerHeight+8
        scrollBy(0,Math.round(shift))
      },mode)
      await settle(page)
      const start=await read()
      if(mode==='desktop') assert.ok(start.first>0 && start.first<12)
      else assert.equal(start.first,mode==='whole'?13:0,mode)
      const number=mode==='desktop'?start.first:mode.endsWith('13') || ['whole','grow'].includes(mode)?13:12
      const end=mode.startsWith('end') || mode.startsWith('shrink')
      if(end) assert.ok(Math.abs(start.boxes[number-1].bottom-height+8)<=1)
      if(mode.startsWith('shrink') || mode==='middle' || mode==='grow'){
        const h=height+(mode==='grow'?80:-24)
        await resize({width,height:h})
        const changed=await read()
        if(end) assert.ok(Math.abs(changed.boxes[number-1].bottom-h+10)<=1)
        else assert.ok(Math.abs(changed.scroll-start.scroll)<=1)
        if(mode==='grow') assert.equal(changed.first,13)
      }
      const positions=[]
      for(const size of [{width:683,height:390},{width,height}]){
        await resize(size)
        const m=await read()
        assert.ok(m.active && m.fits)
        assert.equal(await list.ariaSnapshot(),before)
        const box=m.boxes[number-1]
        positions.push(Math.round(end?box.bottom:box.top))
        if(trial){
          const delta=end?box.bottom-size.height+10:box.top-m.edge-10
          assert.ok(Math.abs(delta)<=2,JSON.stringify({mode,width,size,number,box,delta}))
          if(end) assert.ok(box.top<m.edge)
          if(['desktop','whole','grow'].includes(mode)) assert.equal(m.first,number)
        }
        if(size.width===683 && mode.startsWith('shrink')){
          await resize({width:683,height:366})
          assert.ok(Math.abs((await read()).boxes[number-1].bottom-356)<=1)
        }
      }
      console.log(trial?'trial':'control',root,base,width,long,mode,number,...positions)
    }
    assert.equal(await page.evaluate(()=>window.focusMoves),0)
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
const tmp=mkdtempSync('./ending-test-')
try{
  for(const trial of [false,true]){
    let count=0
    for(const root of ['crm','board']) for(const base of [linked,fallback]){
      for(const [width,height] of [[320,568],[390,844]])
        for(const kind of trial?['single','pair']:['single'])
          count+=await check(browser,tmp,trial,root,base,kind,width,height)
      if(trial) count+=await check(browser,tmp,true,root,base,'single',1366,780)
    }
    console.log(trial?'trial':'control','positions',count)
    assert.equal(count,trial?84:8)
  }
}finally{
  await browser.close()
  rmSync(tmp,{recursive:true,force:true})
}
