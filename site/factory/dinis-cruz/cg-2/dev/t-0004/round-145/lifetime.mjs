// Offline trial. The frame owns view identity. The host owns the shared dialog.
export function visits(remember){
  let serial=0, visit=null
  function retire(){
    if(!visit) return
    const {number,id}=visit
    visit=null
    parent.postMessage({previewLeft:number,id},'*')
  }
  window.addEventListener('pagehide',retire)
  // The read can resolve before the parent receives the retirement event.
  window.addEventListener('message',event=>{
    const port=event.ports[0]
    if(event.source!==parent || !port || !event.data?.checkVisit) return
    const current=visit && visit.filter.isConnected && document.hasFocus() &&
      visit.number===event.data.checkVisit && visit.id===event.data.id
    port.postMessage(!!current)
    port.close()
  })
  const main=document.querySelector('#main')
  new MutationObserver(()=>{
    if(visit && !visit.filter.isConnected) retire()
  }).observe(main,{childList:true,subtree:true})

  // Only move focus on explicit navigation, never on a data refresh.
  document.addEventListener('click',event=>{
    if(!event.composedPath().some(el=>el.dataset?.view==='overview')) return
    const target=main.querySelector('h2.record-counts')
    if(!target || !document.hasFocus()) return
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'center'})
  })

  return (id,payload)=>{
    const filter=document.querySelector('#file-filter')
    if(!filter) return remember(id,payload.path)
    if(filter!==visit?.filter){
      retire()
      visit={filter,number:++serial}
    }
    visit.id=id
    payload.previewVisit=visit.number
    return remember(id,payload.path)
  }
}

export function sharedPreview(frames,host){
  let owner=null
  const close=host._closeHostPreview.bind(host)
  host._closeHostPreview=()=>{
    const dialog=host._hostPreview
    if(!dialog) return
    dialog.el.close()
    close()
    dialog.restore?.()
  }
  function retire(request){
    if(!request || request!==owner) return
    owner=null
    host.turn++
    host._closeHostPreview()
  }
  const epochs=new Map()
  for(const frame of frames){
    epochs.set(frame,0)
    frame.addEventListener('load',()=>{
      epochs.set(frame,epochs.get(frame)+1)
      if(owner?.frame===frame) retire(owner)
    })
  }
  new MutationObserver(()=>{
    if(owner && !owner.frame.isConnected) retire(owner)
  }).observe(document.body,{childList:true,subtree:true})
  window.addEventListener('message',event=>{
    if(owner && event.source===owner.source && event.data?.previewLeft===owner.visit &&
       event.data.id===owner.id) retire(owner)
  })
  return (frame,event)=>{
    const source=event.source, id=event.data.__sgCmdId, visit=event.data.previewVisit
    const epoch=epochs.get(frame)
    const alive=()=>frame.isConnected && frame.contentWindow===source && epoch===epochs.get(frame)
    const request={
      frame,source,visit,id,alive,
      current:()=>owner===request && document.activeElement===frame,
      confirm(){
        if(!alive() || !request.current()) return false
        return new Promise(resolve=>{
          const {port1,port2}=new MessageChannel()
          const finish=valid=>{
            clearTimeout(timer)
            port1.close()
            resolve(valid && alive() && request.current())
          }
          const timer=setTimeout(()=>finish(false),2000)
          port1.onmessage=e=>finish(e.data===true)
          source.postMessage({checkVisit:visit,id},'*',[port2])
        })
      },
      show(turn){
        const dialog=host._hostPreview
        dialog.restore=()=>{
          if(owner===request && alive() && turn===host.turn)
            source.postMessage({previewDismissed:id},'*')
        }
        dialog.el.showModal()
        dialog.el.querySelector('button').focus()
      }
    }
    owner=request
    return request
  }
}
