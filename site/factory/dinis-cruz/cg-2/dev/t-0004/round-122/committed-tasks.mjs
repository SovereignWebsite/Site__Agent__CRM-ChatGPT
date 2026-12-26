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

// Keep the scoped API for known fixture folders. Its counts are folder-only.
export async function committedTasks(crm, reader, root) {
  if (!['crm','board'].includes(root)) return {state:'unavailable'}
  return read(crm,reader,root+'/tasks')
}

// For a whole board the host must supply a complete, recursive root inventory.
// A successful query for an absent prefix also returns [] in the local CLI.
// Read only the manifest and flat task records, never other vault contents.
export async function committedBoard(crm, reader) {
  return read(crm,reader,'')
}

async function read(crm, reader, folder) {
  try {
    const id = reader.id
    if (typeof id !== 'string' || !id.trim()) return {state:'unavailable'}
    const before = localHead(await reader.history())
    const paths = await reader.list(folder)
    if (!Array.isArray(paths)) return {state:'unavailable'}
    const inventory = [...paths]
    if (new Set(inventory).size !== inventory.length || !inventory.every(path =>
        typeof path === 'string' && !/[\\\x00-\x1f]/.test(path) &&
        path.split('/').every(part => part && part !== '.' && part !== '..')))
      return {state:'incomplete'}
    const list = folder ? inventory : inventory.filter(p => /^(crm|board)\/tasks(\/|$)/.test(p))
    if (!list.every(p => (!folder || p.startsWith(folder+'/')) &&
        /^(crm|board)\/tasks\/[a-zA-Z0-9_-]+\.json$/.test(p)))
      return {state:'incomplete'}
    const files = Object.create(null)
    if (!folder) {
      if (!inventory.includes('manifest.json')) return {state:'unavailable'}
      const text = await reader.readText('manifest.json')
      if (typeof text !== 'string' || JSON.parse(text)?.schema !== 'crm.vault/1')
        return {state:'unavailable'}
      files['manifest.json'] = text
    }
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
