// Owner-side check for parsed JSON. The host keeps the trusted write intent
// and supplies a fresh scoped reader. No store or credentials in viewer data.
import {verify,validate} from './adapter.mjs'

function equal(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}

export async function readBack(intent,pull){
  try{
    // Capture the full conditional-write candidate before yielding to I/O.
    const {datasetId,path,proposal:p,record:expected}=structuredClone(intent)
    validate(p)
    if(typeof datasetId!=='string'||!datasetId.trim()||!['board','crm'].some(d=>path===d+'/tasks/'+p.id+'.json')||
       !/^[a-z0-9_-]+$/.test(p.id)||expected.id!==p.id||expected.schema!=='crm.task/1'||expected.deleted||
       expected.owner!==p.owner||expected.stage!==p.stage||expected.next_step!==p.next_step||
       !(Date.parse(expected.updated_at)>Date.parse(p.base)))return 'unverified'
    const receipts=task=>task.history.filter(h=>h.operation===p.operation)
    const wanted=receipts(expected)
    if(wanted.length!==1||wanted[0].at!==expected.updated_at||wanted[0].owner!==p.owner||
       wanted[0].stage!==p.stage||wanted[0].by!==p.owner||!equal(wanted[0].proposal,p))return 'unverified'
    const snapshot=structuredClone(await pull(datasetId,path))
    const r=snapshot.record
    if(snapshot.datasetId!==datasetId||snapshot.path!==path||r.id!==p.id||r.schema!==expected.schema||
       typeof snapshot.recordRevision!=='string'||!snapshot.recordRevision.trim())return 'unverified'
    if(await verify(async()=>r,p)!=='recorded in pulled history'||!equal(receipts(r),wanted))return 'unverified'
    return equal(r,expected)?'matches read-back':'history only'
  }catch{
    return 'unverified'
  }
}
