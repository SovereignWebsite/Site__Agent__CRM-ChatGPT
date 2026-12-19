// Owner-side experiment only. A trusted host supplies the stored origin,
// authenticated actor, scoped store and an atomic conditional write.
// The browser and the proposal never choose the store or the origin.
import {createReviewer} from './review.mjs'
import {apply,verify} from './adapter.mjs'

export async function applyReviewed(store, origin, proposal, at) {
  const source=structuredClone(origin)
  const input=structuredClone(proposal)
  let snapshot
  const reviewer=createReviewer({
    readOrigin:async()=>source,
    readTarget:async()=>{
      // One read binds the compared contents and the conditional write.
      // version must cover dataset, path and revision, including moves.
      const result=await store.latest(source.proposal.id)
      snapshot={...result,record:structuredClone(result.record)}
      return {datasetId:snapshot.datasetId,path:snapshot.path,
        recordRevision:snapshot.recordRevision,task:snapshot.record}
    }
  })
  const review=await reviewer.review(input)
  if(!review.ready){
    // Only a validated proposal for the same dataset and path can reach
    // Record changed. A receipt describes history, never current acceptance.
    if(review.state==='Record changed' && snapshot?.record?.owner===store.actor &&
        store.actor===input.owner && Array.isArray(snapshot.record.history) &&
        await verify(async()=>snapshot.record,input)==='recorded in pulled history'){
      return 'already recorded'
    }
    throw new Error(review.state)
  }
  if(snapshot.version==null || snapshot.version==='' || snapshot.record.deleted)
    throw new Error('No writable revision')
  return apply({
    get actor(){return store.actor},
    get writable(){return store.writable},
    latest:async()=>snapshot,
    compareAndSwap:(id,version,record)=>store.compareAndSwap(id,version,record)
  },review.proposal,at)
}
