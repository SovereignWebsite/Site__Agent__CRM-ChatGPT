// Read-only diagnostic for a disposable fixture with BOTH task folders.
// Compare names within this call. Never return names, blob IDs or host errors.
const folders = ['crm', 'board']
function inventory(rows, prefix = '') {
  if (!Array.isArray(rows)) throw Error()
  const tasks = new Map()
  for (const row of rows) {
    const raw = row?.path || row?.name
    if (typeof raw !== 'string' || !raw.trim()) throw Error()
    const dir = row.dir === true || /dir|folder|tree/i.test(String(row.type || '')) || raw.endsWith('/')
    let path = raw.replace(/^\/+/, '').replace(/\/$/, '')
    if (prefix && !raw.includes('/')) path = prefix + path
    if (!path.startsWith(prefix) || path.split('/').some(part => !part || part === '.' || part === '..')) throw Error()
    if (!/^(crm|board)\/tasks\/[^/]+\.json$/.test(path)) continue
    if (dir || tasks.has(path)) throw Error()
    tasks.set(path, typeof row.blob_id === 'string' && row.blob_id.trim() ? row.blob_id : null)
  }
  return tasks
}

export async function compareFolders(list, {signal} = {}) {
  let calls = 0
  async function get(prefix) {
    if (signal?.aborted) throw Error()
    calls++
    const rows = await list(prefix)
    if (signal?.aborted) throw Error()
    return rows
  }
  try {
    let root
    try { root = await get('') } catch { root = await get('/') }
    const top = inventory(root)
    const result = {}
    let different = false
    for (const dir of folders) {
      const prefix = dir + '/tasks/'
      const local = inventory(await get(prefix), prefix)
      const visible = [...top.keys()].filter(path => path.startsWith(prefix))
      let shared = 0, compared = 0, changed = 0
      for (const path of visible) {
        if (!local.has(path)) continue
        shared++
        if (local.get(path) && top.get(path)) {
          compared++
          if (local.get(path) !== top.get(path)) changed++
        }
      }
      const rootOnly = visible.length - shared, folderOnly = local.size - shared
      result[dir] = {rootOnly, folderOnly, shared, compared, changed}
      if (rootOnly || folderOnly || changed) different = true
    }
    return {status: different ? 'different' : 'same paths', calls, ...result}
  } catch {
    return {status: signal?.aborted ? 'cancelled' : 'unavailable', calls}
  }
}
