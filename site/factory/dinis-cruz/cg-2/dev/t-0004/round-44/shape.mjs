// Optional read-only diagnostic for the synthetic, two-folder copy.
// Pass the host's bound list function. No file reads or names in the result.
export async function listingShape(list, now=()=>performance.now()){
  const counts={calls:0,recursive:0,full:0,leaf:0,name:0,other:0}
  const started=now()
  const finish=status=>({...counts,status,elapsedMs:Math.round(now()-started)})
  async function fetchList(prefix){
    counts.calls++
    return await list(prefix)
  }
  try{
    let root
    try{root=await fetchList('')}catch{root=await fetchList('/')}
    if(!Array.isArray(root))return finish('unavailable')
    const folders=['crm/tasks/','board/tasks/']
    const children=root.map(e=>e?.path||e?.name)
    if(children.some(p=>typeof p!=='string'||!p.trim()))return finish('unavailable')
    const files=children.map(p=>p.replace(/^\/+/, ''))
    if(files.some(p=>p.replace(/\/$/,'').includes('/'))){
      counts.recursive=files.filter(p=>/^(crm|board)\/tasks\/[^/]+\.json$/.test(p)).length
      return finish('nested paths at root')
    }
    for(const folder of folders){
      if(!files.some(p=>p.replace(/\/$/,'')===folder.split('/')[0]))continue
      const entries=await fetchList(folder)
      if(!Array.isArray(entries))return finish('unavailable')
      for(const e of entries){
        const raw=e?.path||e?.name
        if(typeof raw!=='string'||!raw.trim())return finish('unavailable')
        if(!raw.endsWith('.json'))continue
        const p=raw.replace(/^\/+/, '')
        if(p.startsWith(folder)&&!p.slice(folder.length).includes('/'))counts.full++
        else if(raw.includes('/'))counts.other++
        else if(e.path)counts.leaf++
        else counts.name++
      }
    }
    return finish('one level at root')
  }catch{return finish('unavailable')}
}
