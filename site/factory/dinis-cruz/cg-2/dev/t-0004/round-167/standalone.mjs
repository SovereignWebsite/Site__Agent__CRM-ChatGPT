// For reviewers without the team adapter or vault. No simulated adapter verdicts.
import {check} from './check.mjs'
for (const root of ['crm','board']) {
  const task = {schema:'crm.task/1',id:'t-0042',owner:'Design',stage:'working',
    history:[],x_evidence:{revision:'r2'},updated_at:'2026-12-16T09:00:00Z'}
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
  await check({state:'Prepared on copy',expected,candidate})
}
