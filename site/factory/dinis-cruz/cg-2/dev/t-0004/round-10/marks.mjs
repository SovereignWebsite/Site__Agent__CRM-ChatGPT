// One page only. Pass a resolved taskSource. No storage or host calls.
// Check freshness with reopen before toggling. Keep only the last marked text
// per [dataset, task, draft path, revision]. Never log the text.
export function pageMarks() {
  const last = new Map()
  function has(source) {
    return typeof source?.body === 'string' && last.get(source.readKey) === source.body
  }
  function toggle(source) {
    if (!source?.readKey || typeof source.body !== 'string') throw Error('Unresolved draft')
    if (has(source)) last.delete(source.readKey)
    else last.set(source.readKey,source.body)
  }
  return Object.freeze({has,toggle,get size(){return last.size}})
}
