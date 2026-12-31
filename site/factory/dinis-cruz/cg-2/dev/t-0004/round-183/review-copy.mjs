// Rehearsal only. No file, network, identity or remote writer APIs.
// The trusted caller supplies host snapshots. The UI receives text, never
// a mutable reference to the prepared record or the expected source.
import {plan} from './plan.mjs'
import {same} from './readback.mjs'
import {describe} from './result.mjs'

export async function reviewCopy(input){
  const source=structuredClone(input)
  const prepared=await plan(source)
  if(prepared.state!=='Prepared on copy') return {state:prepared.state}
  const {expected,candidate}=prepared
  const before=source.current.snapshot
  const preview=JSON.stringify(candidate,null,2)+'\n'
  let used=false

  function saveCopy(host,visibleText){
    if(used) return {state:'Review expired'}
    used=true
    if(visibleText!==preview) return {state:'Draft changed'}
    const latest=structuredClone(host)
    const current=latest?.current
    if(latest?.writable!==true || latest.actor!==expected.owner)
      return {state:'Check permission'}
    if(!same(latest.proposal,source.proposal) || !same(latest.origin,source.origin))
      return {state:'Review changed'}
    if(current?.datasetId!==expected.datasetId || current.path!==expected.path ||
       current.recordRevision!==expected.recordRevision) return {state:'Source changed'}
    const after=current.snapshot
    // The pilot reviews a small complete snapshot. Ignore enumeration order
    // only. A failed read or a changed sibling requires a fresh review.
    if(!Array.isArray(after?.list) || !after.list.every(p=>typeof p==='string') ||
       !same([...before.list].sort(),[...after.list].sort()) ||
       !same(before.files,after.files)) return {state:'Reload source'}

    // Return a separate map. Never write through the caller's snapshot.
    const files={...after.files,[expected.path]:preview}
    return {state:'Pending verification',files,check:read=>describe(prepared,read)}
  }
  return {state:'Ready to compare',preview,saveCopy}
}
