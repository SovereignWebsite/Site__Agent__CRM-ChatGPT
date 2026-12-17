// Guard the flat task queue, not the draft contents. "complete" is a synthetic
// parent hint only. An adapter must not infer it from a successful file read.
// A trusted, exhaustive ID set can stand in for the hint on pinned fixtures.
export function checkedListing(snapshot, expectedIds) {
  const {dataset,links,files,complete}=snapshot??{}
  const text=x=>typeof x==='string' && x.trim()!==''
  function requireList(condition){
    if(!condition)throw new Error('Task count unavailable')
  }
  requireList(text(dataset) && Array.isArray(links) && files &&
    typeof files==='object' && !Array.isArray(files) &&
    Object.prototype.toString.call(files)==='[object Object]')
  requireList(complete===true || complete===undefined)
  const ids=new Set()
  let open=0
  for(const [path,record] of Object.entries(files)){
    if(!/^crm\/tasks\/[^/]+\.json$/.test(path)){
      requireList(record?.schema!=='crm.task/1')
      continue
    }
    requireList(record?.schema==='crm.task/1' && text(record.id) &&
      path==='crm/tasks/'+record.id+'.json' && text(record.stage) &&
      text(record.owner) && text(record.updated_at))
    ids.add(record.id)
    if(!['done','parked'].includes(record.stage))open++
  }
  for(const link of links)requireList(ids.has(link?.task))
  if(complete!==true){
    requireList(open>0 && expectedIds instanceof Set && ids.size===expectedIds.size)
    for(const id of expectedIds)requireList(ids.has(id))
  }
  return {snapshot,open}
}
