// Copy-only proposal rehearsal. The caller supplies a host-held handover
// and a fresh snapshot. Neither identity nor revision comes from a download.
import {createReviewer} from './review.mjs'
import * as crm from './crm.mjs'
import {taskCoverage} from './title-preview.mjs'
import {apply} from './adapter.mjs'

export async function plan(input) {
  const {proposal, origin, current, actor, writable, now} = structuredClone(input)
  const snapshot = current?.snapshot
  const coverage = taskCoverage(crm,snapshot ?? {})
  if (coverage.state !== 'complete') return {state:coverage.state}
  const text = snapshot.files[current.path]
  if (typeof text !== 'string' || !snapshot.list.includes(current.path))
    return {state:'Missing task'}
  const task = JSON.parse(text)
  if (task.deleted || crm.taskPath(crm.readVault(snapshot.files),task.id) !== current.path)
    return {state:'Wrong task location'}
  const reviewer = createReviewer({
    readOrigin: async () => origin,
    readTarget: async () => ({...current,task})
  })
  const review = await reviewer.review(proposal)
  if (!review.ready) return {state:review.state}
  if (origin.recordText !== text) return {state:'Record bytes changed'}
  if (writable !== true) return {state:'Read only'}
  if (actor !== task.owner) return {state:'Owner required'}
  const expected = {
    datasetId:origin.datasetId, path:review.path,
    recordRevision:origin.recordRevision, recordText:text, owner:actor
  }
  // Reuse the adapter's transformation and history rules in memory.
  // No host writer is used. The eventual store must compare all five
  // expected values atomically, including after an intervening change.
  let candidate
  const status = await apply({
    actor, writable:true,
    latest:async () => ({record:task,version:expected.recordRevision}),
    compareAndSwap:async (id,version,record) => {
      if (id !== proposal.id || version !== expected.recordRevision) return false
      candidate = record
      return true
    }
  },review.proposal,now)
  if (!candidate) return {state:status}
  const files = {...snapshot.files,[review.path]:JSON.stringify(candidate,null,2)+'\n'}
  if (taskCoverage(crm,{...snapshot,files}).state !== 'complete')
    return {state:'Invalid result'}
  return {state:'Prepared on copy',expected,candidate}
}
