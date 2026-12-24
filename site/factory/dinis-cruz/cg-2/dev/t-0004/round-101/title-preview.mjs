// Pure transform for synthetic copies. This is neither a write API nor an identity check.
const check = (ok, message) => { if (!ok) throw new Error(message) }
const flat = /^(?:crm|board)\/tasks\/([^/]+)\.json$/
const nested = /^(?:crm|board)\/tasks\/[^/]+\//

// Decline inputs whose tokens would change on a JSON round trip, including
// duplicate keys or an integer rounded by the JS parser. Ignore formatting only.
function parseTask(text) {
  let record
  try { record = JSON.parse(text) } catch { throw new Error('Unreadable task') }
  const compact = text.replace(/"(?:[^"\\]|\\.)*"|\s+/g, token => token.startsWith('"') ? token : '')
  check(JSON.stringify(record) === compact, 'Task needs lossless JSON review')
  return record
}

// list is a complete successful array of paths. files maps paths to original JSON
// strings. Keep any related model context, but exclude nested task attachments.
const listed = list => Array.isArray(list) && Array.from(list).every(p => typeof p === 'string' && p.length > 0)
function inspect(crm, list, files) {
  check(files && typeof files === 'object' && !Array.isArray(files), 'Incomplete task read')
  const ids = new Set()
  for (const name of list) {
    const match = flat.exec(name)
    if (!match) continue
    check(Object.hasOwn(files, name) && typeof files[name] === 'string', 'Incomplete task read')
    const t = parseTask(files[name])
    check(t?.schema === 'crm.task/1' && t.id === match[1], 'Invalid task identity')
    check(!ids.has(t.id), 'Duplicate task identity')
    ids.add(t.id)
  }
  check(Object.keys(files).every(p => !flat.test(p) || list.includes(p)), 'Unlisted task')
  const input = Object.fromEntries(Object.entries(files).filter(([p]) => !nested.test(p)))
  const vault = crm.readVault(input)
  check(vault.tasks.length + vault.gone.task.length === ids.size, 'Incomplete task model')
  for (const task of vault.tasks) check(!crm.checkTask(vault, task).length, 'Invalid source')
  return {input, vault}
}

// Report counts only for a fully inspected snapshot. Zero open tasks alone
// cannot tell the caller whether any records were listed or completed.
export function taskCoverage(crm, {list, files} = {}) {
  if (!listed(list)) return {state: 'unavailable'}
  let vault
  try { ({vault} = inspect(crm, list, files)) }
  catch { return {state: 'incomplete'} }
  const rows = crm.taskBoard(vault, 0)
  const deleted = vault.gone.task.length
  return {
    state: rows.length || deleted ? 'complete' : 'empty',
    open: rows.filter(t => t.open).length,
    done: rows.filter(t => t.stage === 'done').length,
    parked: rows.filter(t => t.stage === 'parked').length,
    deleted
  }
}

export function previewTitle(crm, {list, files}, {path, baseText, title, by, at}) {
  check(listed(list), 'Listing unavailable')
  check(typeof path === 'string' && flat.test(path) && list.includes(path), 'Target absent')
  check(typeof title === 'string' && title.trim(), 'Title required')
  const {input, vault} = inspect(crm, list, files)
  check(baseText === files[path], 'Stale task snapshot')
  const original = parseTask(baseText)
  check(!original.deleted && original.owner === by, 'Active owner required')
  const edits = crm.editTaskFiles(vault, original.id, {title}, {by, at})
  check(edits.length === 1 && edits[0].path === path, 'Unexpected target')
  const proposed = edits[0].record
  const history = original.history ?? []
  const entry = proposed.history.at(-1)
  check(proposed.id === original.id && proposed.owner === by && proposed.stage === original.stage &&
        proposed.title === title.trim() && proposed.history.length === history.length + 1 &&
        entry.change === 'edit' && entry.by === by && entry.at === proposed.updated_at &&
        entry.fields?.length === 1 && entry.fields[0] === 'title', 'Unexpected model delta')
  check(Date.parse(proposed.updated_at) > Date.parse(original.updated_at), 'Revision did not advance')

  // Apply only the requested delta. In particular do not invent a creation
  // date for an older task, or restore omitted fields after a general edit.
  const record = {...original, title: proposed.title, updated_at: proposed.updated_at,
                  history: [...history, entry]}
  const text = JSON.stringify(record, null, 2) + '\n'
  const reopened = crm.readVault({...input, [path]: text})
  const task = reopened.tasks.find(t => t.id === original.id)
  check(task && !crm.checkTask(reopened, task).length &&
        JSON.stringify(task) === JSON.stringify(record) &&
        crm.taskPath(reopened, task.id) === path, 'Copy failed verification')
  return {path, text}
}
