// One instance per Ask panel. The model object identifies one completed read.
// The callback is synchronous. Track successful suggestions, never CRM records.
export function localSuggestions() {
  const byRead = new WeakMap()
  return function suggest(model, create) {
    const ids = byRead.get(model) ?? new Set()
    const result = create(ids.values())
    if (result?.proposal?.kind === 'task') {
      const id = result.proposal.after?.id
      if (!id || ids.has(id)) return {error:'Ask again after refreshing the tasks.'}
      ids.add(id)
      byRead.set(model,ids)
    }
    return result
  }
}
