// Read-only comparison for reviewed Ask task creates. The reader supplies
// authoritative source, freshness and complete listing evidence. No writes.
function same(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  return Object.keys(a).length===Object.keys(b).length &&
    Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))
}
const direct=/^(crm|board)\/tasks\/([^/]+)\.json$/
const known=s=>typeof s==='string'&&s.trim().length>0
const unknown=reason=>({state:'unknown',reason})
const conflict=(reason,fields=[])=>({state:'conflict',reason,fields})
export function compare(review,read){
  const task=review?.record
  if(!known(review?.source)||!known(review.base)||task?.schema!=='crm.task/1'||
     !known(task.id)||!known(task.owner)||!known(task.title)||!known(task.stage)||
     direct.exec(review.path)?.[2]!==task.id)return unknown('invalid review')
  if(!read||read.source!==review.source)return unknown('source unavailable or different')
  if(read.independent!==true||read.fresh!==true||!known(read.revision)||
     read.revision!==read.endRevision||read.revision===review.base)return unknown('revision not confirmed')
  if(read.complete!==true||!Array.isArray(read.entries))return unknown('incomplete listing')
  const paths=new Set(), hits=[]
  for(const file of read.entries){
    if(!known(file?.path)||paths.has(file.path))return unknown('invalid listing')
    paths.add(file.path)
    const match=direct.exec(file.path)
    if(!match)continue
    if(typeof file.text!=='string')return unknown('unreadable task')
    let record
    try{record=JSON.parse(file.text)}catch{return unknown('malformed task')}
    if(record?.schema!=='crm.task/1'||!known(record.id)||match[2]!==record.id)
      return unknown('invalid task identity')
    if(record.id===task.id)hits.push({path:file.path,record})
  }
  if(!hits.length)return unknown('task not observed')
  if(hits.length!==1)return conflict('duplicate ID')
  if(hits[0].path!==review.path)return conflict('different folder')
  const actual=hits[0].record
  const keys=new Set([...Object.keys(task),...Object.keys(actual)])
  const fields=[...keys].filter(k=>!Object.hasOwn(task,k)||!Object.hasOwn(actual,k)||!same(task[k],actual[k])).sort()
  return fields.length?conflict('different record',fields):{state:'match',revision:read.revision}
}

// The caller owns the draft. A newer check or changed selection supersedes
// pending results. Only the latest callback can update the displayed outcome.
export function checker(show){
  let turn=0
  function clear(){turn++;show(unknown('awaiting independent read'))}
  async function check(review,open){
    const ticket=++turn
    const copy=structuredClone(review)
    show(unknown('checking'))
    let outcome
    try{outcome=compare(copy,await open())}
    catch{outcome=unknown('reader unavailable')}
    if(ticket===turn)show(outcome)
  }
  return {check,clear}
}
