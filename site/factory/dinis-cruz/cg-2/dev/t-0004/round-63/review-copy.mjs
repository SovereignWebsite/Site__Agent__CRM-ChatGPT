// Read-only comparison for new Ask tasks. The owner adapter supplies both
// snapshots and their scope. No dataset or load identity comes from Ask.
const valid = s => typeof s === 'string' && s.trim() !== ''
const rowPath = /^(?:board|crm)\/tasks\/([^/]+)\.json$/
function parseSnapshot(crm, snapshot) {
  const {entries,complete} = snapshot
  if (complete !== true || !Array.isArray(entries)) throw Error()
  const ids = new Map(), text = new Map(), revisions = new Map()
  for (const {path,body,revision} of entries) {
    if (!valid(path) || text.has(path) || !valid(body)) throw Error()
    const record = JSON.parse(body)
    if (path === 'manifest.json') {
      if (record?.schema !== 'crm.vault/1') throw Error()
    } else {
      const match = rowPath.exec(path)
      if (!match || record?.schema !== 'crm.task/1' || record.id !== match[1] || ids.has(record.id)) throw Error()
      if (record.deleted != null && (!valid(record.deleted.by) ||
          !valid(record.deleted.at) || !Number.isFinite(Date.parse(record.deleted.at)))) throw Error()
      ids.set(record.id, record.deleted ? 'restorable ID' : 'occupied ID')
    }
    if (revision != null && !valid(revision)) throw Error()
    if (revision != null) revisions.set(path,revision)
    text.set(path,body)
  }
  if (!text.has('manifest.json')) throw Error()
  const view = crm.readVault(Object.fromEntries(text))
  if (view.tasks.length + view.gone.task.length !== ids.size ||
      view.tasks.some(task => crm.checkTask(view,task).length)) throw Error()
  return {view,ids,text,revisions}
}

// A comparison is never authority to create, reserve, overwrite or confirm.
export function reviewCopy(crm, copy, opened, independent) {
  try {
    if (!valid(copy) || !copy.includes('\n')) return 'invalid draft'
    const line = copy.indexOf('\n')
    const path = copy.slice(0,line).replace(/\r$/,'')
    let draft
    try { draft = JSON.parse(copy.slice(line+1)) } catch { return 'invalid draft' }
    if (typeof draft?.id !== 'string' || !/^org-task[0-9]+$/.test(draft.id) || !valid(draft.title) ||
        draft.schema !== 'crm.task/1' || draft.stage !== 'asked' || draft.deleted != null ||
        rowPath.exec(path)?.[1] !== draft.id) return 'invalid draft'
    if (!valid(opened.scope) || opened.scope !== independent.scope) return 'scope unavailable'
    if (!valid(opened.load) || !valid(independent.load) || opened.load === independent.load) return 'independent load required'
    const base = parseSnapshot(crm,opened)
    const fresh = parseSnapshot(crm,independent)
    if (base.ids.has(draft.id) || crm.taskPath(base.view,draft.id) !== path ||
        crm.checkTask(base.view,draft).length) return 'invalid draft'
    if (fresh.ids.has(draft.id)) return fresh.ids.get(draft.id)
    if (crm.taskPath(fresh.view,draft.id) !== path) return 'layout changed'
    if (base.text.size !== fresh.text.size) return 'inputs changed'
    for (const [name,body] of base.text) if (fresh.text.get(name) !== body) return 'inputs changed'
    for (const [name,revision] of base.revisions)
      if (fresh.revisions.get(name) !== revision) return 'revision changed or lost'
    return base.revisions.size === base.text.size
      ? 'same inputs · ID unreserved' : 'same text only · ID unreserved'
  } catch {
    return 'unverified'
  }
}
