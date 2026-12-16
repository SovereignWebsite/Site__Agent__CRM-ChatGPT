// Read-only. The caller supplies a single coherent snapshot and the original selection.
// Keep the route in memory. Only use the synthetic link table on reviewed copies.
const text = value => typeof value === 'string' && value.trim() !== ''
const one = list => list.length === 1 ? list[0] : undefined

export function taskSource(snapshot, route) {
  const {dataset, id} = route ?? {}
  if (!text(dataset) || snapshot?.dataset !== dataset ||
      !text(id) || !/^[a-z0-9_-]+$/.test(id)) return
  const {files, links} = snapshot
  if (!files || !Array.isArray(links)) return
  const path = 'crm/tasks/' + id + '.json'
  const matches = Object.entries(files).filter(([,t]) => t?.schema === 'crm.task/1' && t.id === id)
  if (one(matches)?.[0] !== path) return
  const t = matches[0][1]
  if (![t.owner,t.stage,t.updated_at].every(text)) return
  const link = one(links.filter(l => l?.task === id))
  if (!link || !text(link.revision) || !text(link.draft) ||
      !/^people\/[a-zA-Z0-9_-]+\/drafts\/[a-zA-Z0-9_-]+\.(md|txt)$/.test(link.draft) ||
      !one(links.filter(l => l?.draft === link.draft)) ||
      !Object.hasOwn(files,link.draft) || !text(files[link.draft])) return
  const readKey = JSON.stringify([dataset,id,link.draft,link.revision])
  return {dataset,path,task:{...t},link:{...link},body:files[link.draft],readKey}
}

// Recheck before revealing or marking a selected draft. An inconsistent revision
// or changed task requires a fresh selection. No implicit fallback to person.
export function reopen(snapshot, selected) {
  if (!selected?.task || !selected.link) return
  const current = taskSource(snapshot, {dataset:selected.dataset, id:selected.task.id})
  if (!current || current.readKey !== selected.readKey || current.body !== selected.body) return
  for (const key of ['owner','stage','updated_at','title','next_step'])
    if (current.task[key] !== selected.task[key]) return
  for (const key of ['actor','person','org'])
    if (current.link[key] !== selected.link[key]) return
  return current
}
