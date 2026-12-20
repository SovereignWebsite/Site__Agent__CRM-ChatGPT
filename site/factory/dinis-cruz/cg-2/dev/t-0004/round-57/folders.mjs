// Read-only diagnostic for a disposable fixture with both task folders by default.
// For a recursive root, advertisedOnly skips folders without direct evidence.
// Compare names within this call. Never return names, blob IDs or host errors.
const folders = ['crm', 'board']
function inventory(rows, prefix = '', advertised) {
  if (!Array.isArray(rows)) throw Error()
  const tasks = new Map()
  for (const row of rows) {
    const raw = row?.path || row?.name
    if (typeof raw !== 'string' || !raw.trim()) throw Error()
    const dir = row.dir === true || /dir|folder|tree/i.test(String(row.type || '')) || raw.endsWith('/')
    let path = raw.replace(/^\/+/, '').replace(/\/$/, '')
    // A recursive prefix response can include its own directory.
    if (prefix && path === prefix.slice(0, -1)) {
      if (!dir || row.type === 'file') throw Error()
      continue
    }
    if (prefix && !raw.includes('/')) path = prefix + path
    if (!path.startsWith(prefix) || path.split('/').some(part => !part || part === '.' || part === '..')) throw Error()
    if (advertised && /^(crm|board)\/tasks$/.test(path)) {
      if (!dir || row.type === 'file') throw Error()
      advertised.add(path.split('/')[0])
    }
    if (!/^(crm|board)\/tasks\/[^/]+\.json$/.test(path)) continue
    if (dir || tasks.has(path)) throw Error()
    advertised?.add(path.split('/')[0])
    tasks.set(path, typeof row.blob_id === 'string' && row.blob_id.trim() ? row.blob_id : null)
  }
  return tasks
}

export async function compareFolders(list, {signal, advertisedOnly = false} = {}) {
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
    const advertised = new Set()
    const top = inventory(root, '', advertised)
    const result = {}
    let different = false
    for (const dir of folders) {
      if (advertisedOnly && !advertised.has(dir)) continue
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
    // Do not report a two-folder match when a prefix was never queried.
    if (advertisedOnly && advertised.size < folders.length) {
      const status = different ? 'different' : advertised.size ? 'one folder checked' : 'not checked'
      return {status, calls, ...result}
    }
    return {status: different ? 'different' : 'same paths', calls, ...result}
  } catch {
    return {status: signal?.aborted ? 'cancelled' : 'unavailable', calls}
  }
}
