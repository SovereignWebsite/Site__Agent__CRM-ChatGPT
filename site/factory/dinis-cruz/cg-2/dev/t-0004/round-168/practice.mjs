export function practice(root) {
  const task = {schema:'crm.task/1',id:'t-0042',owner:'Design',stage:'working',
    history:[],x_evidence:{source:'synthetic-note-1',revision:'r2'},updated_at:'2026-12-16T09:00:00Z'}
  const proposal = {schema:'crm.change-proposal/1',id:task.id,owner:task.owner,
    base:task.updated_at,requester:'Practice reviewer',stage:'waiting',
    next_step:'Confirm both dates',reason:'Awaiting a reply',operation:'practice-01'}
  const at = '2026-12-29T09:30:00Z'
  const entry = {stage:proposal.stage,by:task.owner,owner:task.owner,
    at,operation:proposal.operation,proposal}
  const expected = {datasetId:'alpha001',path:root+'/tasks/t-0042.json',
    recordRevision:'v1',recordText:JSON.stringify(task,null,2)+'\n',owner:task.owner}
  const candidate = {...task,stage:proposal.stage,next_step:proposal.next_step,
    updated_at:at,history:[entry]}
  return {state:'Prepared on copy',expected,candidate}
}

export function sample(prepared,history,change) {
  const {expected:{datasetId,path},candidate} = prepared
  const task = structuredClone(candidate)
  const other = structuredClone(task.history.at(-1))
  if (history !== 'duplicate') other.proposal.reason = 'Different reason'
  switch(history) {
    case 'first': task.history.splice(-1,0,other); break
    case 'last': case 'duplicate': task.history.push(other); break
    case 'replace': task.history.splice(-1,1,other); break
    case 'missing': delete task.history; break
    case 'single': break
    default: throw new Error('Unknown example')
  }
  if (change) task.x_evidence.revision = 'r3'
  return {datasetId,path,recordRevision:'v2',recordText:JSON.stringify(task,null,2)+'\n'}
}
