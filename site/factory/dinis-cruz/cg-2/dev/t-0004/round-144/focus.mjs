// Synthetic trial only. These functions run in separate browser documents.
export function rememberOpener(){
  let current
  window.addEventListener('pagehide',()=>{ current=null })
  // If the reader tabs away while the read is pending, remember that
  // destination before modal focus causes the frame to lose its active row.
  document.addEventListener('focusin',event=>{
    if(current && event.target!==document.body) current.destination=event.target
  })
  window.addEventListener('message',event=>{
    if(event.source!==parent || !current || event.data?.previewDismissed!==current.id) return
    const {element,path,filter,destination}=current
    current=null
    const active=document.activeElement
    if(active!==document.body && active!==element && active!==filter) return
    if(destination!==element && destination.isConnected) destination.focus()
    else if(element.isConnected && element.dataset.filePath===path) element.focus()
    else if(filter?.isConnected) filter.focus()
  })
  return (id,path)=>{
    const element=document.activeElement
    current=element?.dataset.filePath===path
      ? {id,path,element,destination:element,filter:document.getElementById('file-filter')} : null
    return ()=>{ if(current?.id===id) current=null }
  }
}

export function modalHost(frame,host){
  // One app instance per harness. The same WindowProxy can survive a navigation.
  let generation=0
  function invalidate(){
    generation++
    host.turn++
    host._closeHostPreview()
  }
  frame.addEventListener('load',invalidate)
  const detach=new MutationObserver(()=>{
    if(!frame.isConnected){
      detach.disconnect()
      invalidate()
    }
  })
  detach.observe(frame.parentNode,{childList:true})
  const close=host._closeHostPreview.bind(host)
  host._closeHostPreview=()=>{
    const dialog=host._hostPreview
    if(!dialog) return
    dialog.el.close()
    close()
    dialog.restore?.()
  }
  return event=>{
    const source=event.source, id=event.data.__sgCmdId, issued=generation
    const alive=()=>frame.isConnected && source===frame.contentWindow && issued===generation
    return {
      alive,
      show(turn){
        const dialog=host._hostPreview
        dialog.restore=()=>{
          if(alive() && turn===host.turn) source.postMessage({previewDismissed:id},'*')
        }
        dialog.el.showModal()
        dialog.el.querySelector('button').focus()
      }
    }
  }
}
