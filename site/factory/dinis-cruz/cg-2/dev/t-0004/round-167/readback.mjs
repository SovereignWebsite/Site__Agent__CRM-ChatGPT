// Host-private inputs from round 166 and a separate, fresh task read.
// The result is display-only. No state authorises retry or another write.
export function readback(prepared, pulled) {
  const unknown = 'Unverified'
  const ambiguous = 'Review history'
  if (prepared?.state !== 'Prepared on copy' || !pulled) return unknown
  const {expected, candidate} = prepared
  const {datasetId, path, recordRevision, recordText} = pulled
  if (!expected || !Array.isArray(candidate?.history) ||
      ![datasetId,path,recordRevision,recordText].every(s => typeof s === 'string' && s.trim()) ||
      datasetId !== expected.datasetId || path !== expected.path) return unknown
  const entry = candidate.history.at(-1)
  const op = entry?.operation
  if (!op || entry.proposal?.operation !== op ||
      candidate.history.filter(h => h?.operation === op).length !== 1) return ambiguous

  let task
  try { task = JSON.parse(recordText) } catch { return unknown }
  if (task?.id !== candidate.id || task.schema !== 'crm.task/1') return unknown
  if (recordText === expected.recordText) return unknown
  if (!Array.isArray(task.history)) return ambiguous
  const matches = task.history.filter(h => h?.operation === op)
  if (matches.length > 1 || (matches.length === 1 &&
      JSON.stringify(matches[0]) !== JSON.stringify(entry))) return ambiguous
  if (recordRevision === expected.recordRevision ||
      recordText !== JSON.stringify(candidate,null,2)+'\n') return 'Review changes'
  return 'Recorded in this copy'
}
