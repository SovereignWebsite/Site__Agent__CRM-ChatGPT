// Read-only projection of a CRM log. Keep the original JSON for a lossless handoff.
// Never use historical suggestions to infer a save, reserve an ID or grant an action.
const outcomes = new Set(['pending','offered','withheld','preparing','previewed','unverified',
  'dismissed','stopped','failed','unknown'])
const sources = new Set(['current','expired','untracked'])

export function readTaskHistory(text, importLog) {
  if (typeof text !== 'string') throw new TypeError('Expected the original JSON text')
  const log = JSON.parse(text)
  if (log?.schema !== 'crm.agent-log/1' || !Array.isArray(log.events)) {
    throw new TypeError('Expected a CRM session log')
  }
  // importLog can filter entries. Never transfer indexes across that change.
  const events = importLog(log)
  if (events.length !== log.events.length || events.some((e,i) => e !== log.events[i])) {
    throw new Error('The importer changed the event sequence')
  }
  const annotated = Object.hasOwn(log,'task_reviews')
  const reviews = log.task_reviews
  if (annotated && !Array.isArray(reviews)) throw new Error('Invalid task review list')
  const tasks = []
  for (const [i,event] of events.entries()) {
    if (event.type !== 'proposal' || event.proposal?.kind !== 'task') continue
    if (!Number.isSafeInteger(event.turn) || event.turn < 1) throw new Error('Invalid task turn')
    const review = reviews?.[tasks.length]
    if (annotated && (review?.event_index !== i || review.history_only !== true ||
        !outcomes.has(review.outcome) || !sources.has(review.source))) {
      throw new Error('Incomplete or inconsistent task review at event '+i)
    }
    tasks.push(Object.freeze({eventIndex:i, turn:event.turn, historyOnly:true,
      outcomeAtExport:review?.outcome ?? 'unknown', sourceAtExport:review?.source ?? 'untracked'}))
  }
  if (annotated && reviews.length !== tasks.length) throw new Error('Unexpected task reviews')
  return Object.freeze({annotated, tasks:Object.freeze(tasks), originalText:()=>text})
}
