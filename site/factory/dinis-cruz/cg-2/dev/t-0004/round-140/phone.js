// Runs inside a generated exercise. No storage, remote input or microphone.
;(()=>{
  const one=selector=>document.querySelector(selector)
  const dialog=one('#trial')
  const heading=one('#trial-heading')
  const toggle=one('#exercise-toggle')
  const rows=()=>document.querySelectorAll('main button[data-file-path]')
  const query='  T-0042 '
  const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  const restart=one('#reset-trial')
  restart.onclick=()=>location.reload()
  function show(title){
    one('#choose-test').hidden=true
    restart.hidden=false
    heading.textContent=title
    if(!dialog.open) dialog.showModal()
    heading.focus()
  }
  function stop(){
    one('#trial-result').hidden=true
    show('Check interrupted. Start over.')
  }
  function measure(button,target){
    const vp=visualViewport
    return {
      top:button.getBoundingClientRect().top-Math.max(vp.offsetTop,one('#nav').getBoundingClientRect().bottom),
      bottom:vp.offsetTop+vp.height-target.getBoundingClientRect().bottom,
      layout:scrollY, visual:vp.pageTop, scale:vp.scale,
      focus:document.activeElement===button && button.matches(':focus-visible')
    }
  }
  function describes(button){
    const id=button.getAttribute('aria-describedby')
    return id && button.nextElementSibling?.id===id && button.nextElementSibling.matches('[role=alert]') ? id : null
  }
  async function begin(mode){
    dialog.close()
    one('#nav [data-view="files"]').click()
    const input=one('#file-filter')
    input.value=query
    input.dispatchEvent(new Event('input',{bubbles:true}))
    const path='board/tasks/t-0042.json'
    if(rows().length!==65 || rows()[32].dataset.filePath!==path) return stop()
    rows()[32].click()
    const original=one('main pre').textContent
    if(JSON.parse(original).x_evidence.revision!=='r3') return stop()
    await toggle.onclick()
    one('main .crumbs button').click()
    await frame()
    const a=rows()[32], b=rows()[33]
    if(!b || a.dataset.filePath!==path || document.activeElement!==a) return stop()
    const lists=window.__lists.length
    const pair=mode==='pair'
    let finish, running=false, ready=false
    // The setup controls belong to the original exercise. Keep its restore logic.
    toggle.closest('section').hidden=true
    const previous=window.sg.ui.preview
    window.sg.ui.preview=p=>{
      if(p===path && !finish) return new Promise(resolve=>{finish=resolve})
      if(p===b.dataset.filePath && pair && finish && !running){
        settle().catch(stop)
        return {ok:false}
      }
      stop()
      return {ok:true}
    }
    b.addEventListener('focus',()=>{
      if(!pair && finish && !running) settle().catch(stop)
    })
    async function settle(){
      running=true
      await frame()
      const own=describes(b)
      if(!!own!==pair) return stop()
      const target=pair?b.nextElementSibling:b
      target.scrollIntoView({block:'end'})
      await frame()
      await new Promise(done=>setTimeout(done,120))
      const alignedPosition=measure(b,target)
      if(mode==='outside'){
        // Pinch zoom may consume a scroll in the visual viewport.
        for(let i=0;i<3;i++){
          const moved=alignedPosition.bottom-measure(b,target).bottom
          if(Math.abs(moved-1)<0.01) break
          scrollBy(0,moved-1)
          await frame()
        }
      }
      const before=measure(b,target)
      const delta=alignedPosition.bottom-before.bottom
      finish({ok:false})
      await new Promise(done=>setTimeout(done,250))
      const after=measure(b,target)
      const intact=!!describes(a) && describes(b)===own && !one('main pre') &&
        one('#file-filter')?.value===query && window.__lists.length===lists
      const focused=before.focus && after.focus && before.top>=0 && after.top>=0
      const stable=before.layout===after.layout && before.visual===after.visual
      const aligned=Math.abs(before.bottom)<=(before.scale===1?0.5:1.5)
      let outcome='Review this run'
      if(intact && focused && before.scale===after.scale){
        if(mode==='outside'){
          if(Math.abs(delta-1)<0.01 && before.bottom<0 && stable && after.bottom<0) outcome='Scroll position held'
        }else if(aligned){
          if(after.bottom>=8 && after.bottom<9) outcome='File stayed visible'
          else if(pair && before.top+before.bottom<8 && after.top<1 &&
            Math.abs(after.bottom-before.bottom-Math.floor(before.top))<0.01) outcome='Space limited'
        }
      }
      const label=pair?'Warning 34':mode==='outside'?'One pixel out':'File 34'
      one('#readings').textContent=[
        label+' · '+Math.round(after.scale*100)+'% · DPR '+devicePixelRatio,
        'Bottom clearance (CSS px)',
        'Offset  '+delta.toFixed(3),
        'Before  '+before.bottom.toFixed(3),
        'After   '+after.bottom.toFixed(3),
        'Top     '+after.top.toFixed(3),
        'Focus on 34   '+(focused?'yes':'check'),
        'Alerts and filter   '+(intact?'intact':'check'),
        'Scroll moved   '+(stable?'no':'yes')
      ].join('\n')
      // Leave the viewer alone until the reviewer explicitly requests the result.
      ready=true
      b.addEventListener('click',event=>{
        event.stopImmediatePropagation()
        event.preventDefault()
        window.sg.ui.preview=previous
        one('#trial-result').hidden=false
        show(outcome)
      },{capture:true,once:true})
    }
    one('#restore-trial').onclick=async event=>{
      if(!ready) return
      event.currentTarget.disabled=true
      try{
        await toggle.onclick()
        const file=Array.from(rows()).find(row=>row.dataset.filePath===path)
        file.click()
        one('#comparison').textContent=one('main pre').textContent===original?
          'Restored task matches the original.':'Task changed. Review the copy.'
      }catch{stop()}
    }
  }
  for(const button of dialog.querySelectorAll('[data-mode]')){
    button.onclick=()=>begin(button.dataset.mode).catch(stop)
  }
  dialog.showModal()
})()
