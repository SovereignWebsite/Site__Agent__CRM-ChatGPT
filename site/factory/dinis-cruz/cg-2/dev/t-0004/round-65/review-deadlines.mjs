import {validTaskDay} from './task-day.mjs'
import {reviewBatch} from './review-batch.mjs'

// Only inspect copied new task drafts. Preserve the snapshot and overlap
// evidence even when the owner must correct a date.
function deadline(crm,text) {
  if (typeof text !== 'string' || !text.includes('\n')) return 'unknown'
  try {
    const draft = JSON.parse(text.slice(text.indexOf('\n')+1))
    if (draft?.schema !== 'crm.task/1') return 'unknown'
    const due = draft.next_step_due
    if (due == null) return 'undated'
    const valid = typeof crm.taskDueEnd === 'function' ? Number.isFinite(crm.taskDueEnd(due)) : validTaskDay(due)
    if (!valid) return 'check due date'
    if (typeof draft.next_step !== 'string' || !draft.next_step.trim()) return 'check next step'
    return 'calendar day'
  } catch { return 'unknown' }
}

export function reviewDeadlines(crm, copies, opened, fresh) {
  const batch = reviewBatch(crm,copies,opened,fresh)
  const items = batch.items.map((item,i)=>({...item,deadline:deadline(crm,copies[i])}))
  const check = items.some(item=>!['calendar day','undated'].includes(item.deadline))
  const state = check && batch.state !== 'unverified' ? 'review required' : batch.state
  return {state,items}
}
