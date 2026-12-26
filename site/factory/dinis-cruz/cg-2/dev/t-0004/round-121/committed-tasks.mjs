import {taskCoverage} from './title-preview.mjs'

// For sgit-ai 0.27.0 history log -n 1 --json. Never substitute a timestamp.
export function localHead(log) {
  const id = log?.to_commit
  if (log?.schema !== 'history_log_v1' || log.commit_count !== 1 ||
      !Array.isArray(log.commits) || log.commits.length !== 1 ||
      typeof id !== 'string' || !/^obj-cas-imm-[a-f0-9]{12}$/.test(id) ||
      id !== log.commits[0]?.commit_id) throw Error('Local revision unavailable')
  return id
}

// The caller binds all three operations to one local clone. Only flat task
// fixtures are supported. Both the ID and the complete listing come from the
// reader, never from a proposal. A retry starts over with a new listing.
export async function committedTasks(crm, reader, root) {
  try {
    const id = reader.id
    if (!['crm','board'].includes(root) || typeof id !== 'string' || !id.trim())
      return {state:'unavailable'}
    const before = localHead(await reader.history())
    const folder = root + '/tasks'
    const paths = await reader.list(folder)
    if (!Array.isArray(paths)) return {state:'unavailable'}
    const list = [...paths]
    if (new Set(list).size !== list.length || !list.every(p =>
        typeof p === 'string' && p.startsWith(folder + '/') &&
        /^[a-zA-Z0-9_-]+\.json$/.test(p.slice(folder.length+1))))
      return {state:'incomplete'}
    const files = Object.create(null)
    for (const path of list) files[path] = await reader.readText(path)
    const after = localHead(await reader.history())
    if (id !== reader.id) return {state:'unavailable'}
    if (before !== after) return {state:'changed'}
    const snapshot = Object.freeze({id,list:Object.freeze(list),files:Object.freeze(files)})
    const coverage = taskCoverage(crm,snapshot)
    if (!['empty','complete'].includes(coverage.state)) return {state:'incomplete'}
    return {...coverage, snapshot}
  } catch {
    return {state:'unavailable'}
  }
}
