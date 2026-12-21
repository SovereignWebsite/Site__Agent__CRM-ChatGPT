// A small set of copied Ask tasks with one trusted original snapshot.
// Compare each with the same fresh load and also with the other copies.
import {reviewCopy} from './review-copy.mjs'

const unchanged = new Set(['same inputs · ID unreserved','same text only · ID unreserved'])
const comparable = new Set([...unchanged,'occupied ID','restorable ID','layout changed',
  'inputs changed','revision changed or lost'])

export function reviewBatch(crm, copies, opened, fresh) {
  if (!Array.isArray(copies) || !copies.length) return {state:'unverified',items:[]}
  const groups = new Map()
  const items = Array.from(copies, text => {
    const snapshot = reviewCopy(crm,text,opened,fresh)
    const item = {snapshot,overlap:'unknown'}
    if (comparable.has(snapshot)) {
      // reviewCopy already validated the JSON, ID and original task path.
      const {id} = JSON.parse(text.slice(text.indexOf('\n')+1))
      if (!groups.has(id)) groups.set(id,{first:text,different:false,members:[]})
      const group = groups.get(id)
      if (group.first !== text) group.different = true
      group.members.push(item)
    }
    return item
  })
  const partial = items.some(item => !comparable.has(item.snapshot))
  for (const {different,members} of groups.values()) {
    const overlap = different ? 'competing drafts' : members.length > 1 ? 'repeated text'
      : partial ? 'unknown' : 'none'
    for (const item of members) item.overlap = overlap
  }
  const clear = items.every(item => unchanged.has(item.snapshot) && item.overlap === 'none')
  return {state:partial ? 'unverified' : clear ? 'no overlap · IDs unreserved' : 'review required',items}
}
