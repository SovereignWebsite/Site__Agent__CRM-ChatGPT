// Synthetic parent callbacks only. A single task and draft must identify
// each other uniquely in the inventory. No ordering or object identity assumed.
export class LinkConflict extends Error {
  constructor() { super('Cannot confirm task links') }
}

function associations(links) {
  if (!Array.isArray(links)) throw new LinkConflict()
  const byTask = new Map()
  const used = new Set()
  for (const link of links) {
    const {task,draft,revision,person,org,actor} = link ?? {}
    const required = [task,draft,revision]
    const labels = [person,org,actor]
    if (required.some(s => typeof s !== 'string' || !s.trim()) ||
        labels.some(s => s !== undefined && typeof s !== 'string') ||
        byTask.has(task) || used.has(draft)) throw new LinkConflict()
    used.add(draft)
    byTask.set(task,[draft,revision,...labels])
  }
  return byTask
}

export function compareLinks(first, last) {
  const before = associations(first)
  const after = associations(last)
  if (before.size !== after.size) throw new LinkConflict()
  for (const [task,values] of before) {
    const current = after.get(task)
    if (!current || values.some((value,i) => value !== current[i])) throw new LinkConflict()
  }
}

// Copy-only experiment. These are simulator callbacks, not SG/Vault API names.
// The caller supplies an authoritative manifest for this task-and-draft view.
// Reject the entire read if any response cannot be bound to its starting scope.
export async function inventorySnapshot(parent) {
  const check = ok => { if (!ok) throw new Error('Inventory unavailable') }
  const text = value => typeof value === 'string' && value.trim() !== ''
  const count = value => Number.isSafeInteger(value) && value >= 0
  const {dataset,revision,pages,total,links} = structuredClone(await parent.head())
  check(text(dataset) && text(revision) && count(pages) && count(total))
  check(pages <= total && (pages > 0 || total === 0) && Array.isArray(links))
  const scope = Object.freeze({dataset,revision})
  function bound(reply) {
    check(reply?.dataset === dataset && reply.revision === revision)
  }
  const paths = new Set()
  for (let index=0; index<pages; index++) {
    const page = await parent.page(scope,index)
    bound(page)
    check(page.index === index && Array.isArray(page.paths) && page.paths.length > 0)
    for (const path of page.paths) {
      check(text(path) && !paths.has(path) && paths.size < total)
      check(/^(crm\/tasks\/[a-z0-9_-]+\.json|people\/[a-zA-Z0-9_-]+\/drafts\/[a-zA-Z0-9_-]+\.(md|txt))$/.test(path))
      paths.add(path)
    }
  }
  check(paths.size === total)
  const files = Object.create(null)
  for (const path of paths) {
    const file = await parent.read(scope,path)
    bound(file)
    check(file.path === path && file.value != null)
    if (path.startsWith('crm/tasks/')) {
      check(file.value.schema === 'crm.task/1' && path === 'crm/tasks/'+file.value.id+'.json')
    } else check(text(file.value))
    files[path] = structuredClone(file.value)
  }
  for (const link of links)
    check(paths.has('crm/tasks/'+link?.task+'.json') && paths.has(link?.draft))
  const final = structuredClone(await parent.head())
  bound(final)
  check(final.total === total && final.pages === pages)
  compareLinks(links,final.links)
  return {dataset,files,links,complete:true}
}
