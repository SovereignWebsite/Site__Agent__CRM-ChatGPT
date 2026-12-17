// Ephemeral viewer experiment. The token is local to one completed load.
// It cannot attest remote freshness, authorize a write or replace owner review.
export function taskGuard() {
  let epoch, ready=false
  const issued=new WeakMap()
  const retry='Task data changed or is unavailable. Refresh tasks and ask again.'
  function begin() {
    ready=false
    return epoch={}
  }
  function finish(ticket,complete) {
    if(ticket===epoch)ready=complete===true
  }
  function tools(create) {
    if(!ready)return []
    const ticket=epoch
    return create().map(tool=>({...tool,async run(...args){
      if(!ready || ticket!==epoch)return retry
      const result=await tool.run(...args)
      if(!ready || ticket!==epoch)return retry
      if(result?.proposal?.kind==='task')issued.set(result.proposal,ticket)
      return result
    }}))
  }
  function confirm(p,copy){
    if(p.kind==='task' && (!ready || !issued.has(p) || issued.get(p)!==epoch))
      return {message:retry}
    return copy(p)
  }
  return {begin,finish,tools,confirm}
}
