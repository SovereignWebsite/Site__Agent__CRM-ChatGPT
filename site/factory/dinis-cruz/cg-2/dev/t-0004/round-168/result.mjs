import {readback} from '../round-167/readback.mjs'

// Preserve the receipt decision. Only compare evidence from the bound task.
// Compare JSON objects without treating property order as an evidence edit.
function same(a,b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length &&
    keys.every(k => Object.hasOwn(b,k) && same(a[k],b[k]))
}

export function describe(prepared,pulled) {
  const state = readback(prepared,pulled)
  if (state === 'Unverified') return {state}
  const {candidate,expected} = prepared
  const task = JSON.parse(pulled.recordText)
  const operation = candidate.history.at(-1).operation
  const entries = Array.isArray(task.history)
    ? task.history.filter(h => h?.operation === operation).length : null
  const evidenceChanged = !same(candidate.x_evidence,task.x_evidence)
  return {state,entries,evidenceChanged,path:expected.path,
    owner:candidate.owner,next:candidate.next_step}
}

// Render into a dedicated result region after an explicit check. Never edit the draft.
export function showResult(region,result) {
  const {state,entries,evidenceChanged,path,owner,next} = result
  const parts = [state]
  if (path) {
    if (state === 'Review history') parts.push(entries === null ? 'History unavailable'
      : entries + (entries === 1 ? ' entry' : ' entries') + ' for this operation')
    if (evidenceChanged) parts.push(state === 'Review history'
      ? 'Evidence changed too' : 'Evidence changed')
    parts.push('Source · '+path,'Reviewed owner · '+owner,'Proposed next step · '+next)
  }
  if (state !== 'Recorded in this copy') parts.push('Keep the draft and check the source before retrying.')
  region.replaceChildren(...parts.map((text,i) => {
    const node = region.ownerDocument.createElement(i ? 'p' : 'h2')
    node.textContent = text
    return node
  }))
  region.setAttribute('aria-label',parts.join('. '))
  region.tabIndex = -1
  region.focus()
}
