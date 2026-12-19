// No provider or writer. Exercise the CRM's own draft construction and board.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const sample=JSON.parse(readFileSync('data.json')).files['crm/tasks/t-0043.json']
const at='2028-02-01T12:00:00Z', now=Date.parse(at)
for(const build of ['branch','dated','study']){
  const crm=await import('./'+build+'/crm/model/crm.mjs')
  const {proposeTask}=await import('./'+build+'/crm/llm/tools.mjs')
  const fixed=build==='study'
  const v={orgs:[],people:[],tasks:[structuredClone(sample)]}
  const before=structuredClone(v)
  const draft=(due,step='Check the agenda')=>proposeTask(v,{
    title:'Schedule the next meeting',next_step:step,next_step_due:due
  },{crm,owner:'Dev',by:'Design',now})
  for(const due of ['2000-02-29','2028-02-29','2029-01-01','2028-12-31']){
    const {proposal,error}=draft(due)
    assert.ok(proposal,error)
    assert.equal(proposal.after.next_step_due,due)
    assert.deepEqual(crm.checkTask(v,proposal.after),[])
    assert.ok(draft(due,'').error)
  }
  assert.ok(draft('29/02/2028').error)
  assert.ok(draft(null).proposal)
  const invalid=['1900-02-29','2027-02-29','2028-02-30','2028-04-31','2028-13-01','2028-00-10','0000-01-01']
  let accepted=0
  for(const due of invalid){
    const result=draft(due)
    if(result.proposal){
      accepted++
      assert.equal(result.proposal.after.next_step_due,due)
    }
    assert.equal(Boolean(result.error),fixed)
    if(fixed)assert.match(result.error,/real calendar day/)
  }
  assert.deepEqual(v,before)
  const t={...sample,next_step_due:'2028-02-29'}
  const midnight=Date.parse('2028-03-01T00:00:00Z')
  const overdue=(task,stamp)=>crm.taskBoard({tasks:[task]},stamp)[0].overdue
  let early=0
  for(let i=1;i<=1000;i++)if(overdue(t,midnight-i))early++
  assert.equal(early,fixed?0:999)
  assert.ok(overdue(t,midnight))
  for(const stage of ['done','parked'])assert.equal(overdue({...t,stage},midnight),false)
  // An existing impossible date must not prevent a correction or unrelated change.
  const legacy={...t,next_step_due:'2028-02-30'}
  const existing={...v,tasks:[legacy]}
  const edit=due=>crm.taskFile(existing,{...legacy,at,by:'Dev',next_step_due:due,next_step:'Check agenda again'})[0].record
  assert.equal(edit(legacy.next_step_due).next_step_due,legacy.next_step_due)
  assert.equal(edit('2028-03-01').next_step_due,'2028-03-01')
  if(fixed)assert.throws(()=>edit('2028-02-31'),/real calendar day/)
  assert.equal(overdue(legacy,Date.parse('2028-03-02T00:00:00Z')),!fixed)
  console.log(build,accepted,'of',invalid.length,'impossible draft dates accepted,',early,'early milliseconds')
}
