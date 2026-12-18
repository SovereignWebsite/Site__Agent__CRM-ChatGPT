// t-0004 · Read-only review. The host supplies both readers out of band.
// The proposal has no authority to choose either dataset or the source record.
export function createReviewer({readOrigin, readTarget}) {
  const fields = ['schema','id','owner','base','requester','stage','next_step','reason','operation']
  const stages = new Set(['asked','accepted','working','waiting','done','parked'])
  const present = value => typeof value === 'string' && value.trim().length > 0
  function valid(p) {
    return p && p.schema === 'crm.change-proposal/1' &&
      Object.keys(p).length === fields.length &&
      fields.every(k => Object.hasOwn(p,k) && present(p[k])) &&
      /^[a-z0-9_-]+$/.test(p.id) && stages.has(p.stage) && Number.isFinite(Date.parse(p.base))
  }
  let generation = 0
  function invalidate() { generation++ }
  async function review(input) {
    const run = ++generation
    const stop = state => ({ready:false,state:run === generation ? state : 'Review superseded'})
    try {
      // Compare complete field values independent of JSON key order.
      const proposal = structuredClone(input)
      if (!valid(proposal)) return stop('Invalid proposal')
      const origin = structuredClone(await readOrigin())
      if (run !== generation) return stop()
      if (!origin || !present(origin.datasetId) || !present(origin.recordRevision) ||
          !valid(origin.proposal)) return stop('Source unknown')
      if (!fields.every(k => origin.proposal[k] === proposal[k])) return stop('Proposal mismatch')
      // The original folder is part of identity. Never search by ID after a move.
      const path = origin.path
      const filename = proposal.id + '.json'
      if (path !== 'crm/tasks/' + filename && path !== 'board/tasks/' + filename)
        return stop('Source record mismatch')

      // A single, fresh host snapshot must describe the active dataset and task.
      const target = structuredClone(await readTarget(path))
      if (run !== generation) return stop()
      if (!target || !present(target.datasetId)) return stop('Destination unknown')
      if (origin.datasetId !== target.datasetId) return stop('Different dataset')
      const task = target.task
      if (target.path !== path || task?.schema !== 'crm.task/1' ||
          task.id !== proposal.id) return stop('Different record')
      if (!present(target.recordRevision)) return stop('Revision unavailable')
      if (target.recordRevision !== origin.recordRevision ||
          task.updated_at !== proposal.base || task.owner !== proposal.owner) return stop('Record changed')
      return {ready:true,state:'Ready for owner review',path,proposal}
    } catch {
      return stop('Context unavailable')
    }
  }
  return {review,invalidate}
}

// A synthetic host captures the original proposal at creation. Its two sources
// deliberately share the task ID, owner, timestamp, record version and label.
// This is a fixture, not an implementation of hosted identity or an inbox.
export function examples() {
  function source(datasetId, operation) {
    const path = 'crm/tasks/t1.json'
    const task = {schema:'crm.task/1',id:'t1',owner:'Example owner',stage:'working',
      updated_at:'2026-12-16T01:00:00Z',next_step:'Review layout'}
    const original = {schema:'crm.change-proposal/1',id:task.id,owner:task.owner,
      requester:'Design',stage:'waiting',next_step:'Check layout',reason:'Ready for review',
      base:task.updated_at,operation}
    const metadata = {datasetId,path,recordRevision:'v1',label:'Task workspace'}
    return {
      exportJSON: () => JSON.stringify(original),
      readOrigin: () => structuredClone({...metadata,proposal:original}),
      readTarget: () => structuredClone({...metadata,task})
    }
  }
  return {orchard:source('fixture-24','example-1'),harbour:source('fixture-81','example-2')}
}
