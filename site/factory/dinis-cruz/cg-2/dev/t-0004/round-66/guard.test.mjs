// Compare the two copies without requiring a host, LLM or write access.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as before from './combined/crm/model/crm.mjs'
import * as after from './guard/crm/model/crm.mjs'
import {makeTaskTools} from './guard/crm/llm/tools.mjs'
const at='2028-03-01T00:00:00Z'
const now=Date.parse(at)
const row=(id,day)=>({schema:'crm.task/1',id,title:'Review '+id,owner:'Dev',stage:'working',
  next_step:'Review date',updated_at:at,...(day?{next_step_due:day}:{})})
function* permutations(list){
  if(!list.length){yield [];return}
  for(const item of list)for(const rest of permutations(list.filter(r=>r!==item)))yield [item,...rest]
}
test('preserve existing model output across 720 permutations and three instants',()=>{
  const rows=[undefined,'2025-02-29','2028-02-29','2028-03-01','9999-12-31','0000-01-01']
    .map((day,i)=>row('t-'+i,day))
  const original=structuredClone(rows)
  let n=0
  for(const tasks of permutations(rows)){
    for(const stamp of [now-1000,now-1,now]){
      const input=structuredClone(tasks)
      assert.deepEqual(after.taskBoard({tasks},stamp),before.taskBoard({tasks:input},stamp))
      n++
    }
  }
  assert.equal(n,2160)
  assert.deepEqual(rows,original)
})
test('same-day early overdue flag remains visible to model reviewers',()=>{
  const v={tasks:[row('t-1','2028-02-29')]}
  for(const crm of [before,after]){
    assert.equal(crm.taskBoard(v,now-1000)[0].overdue,false)
    assert.equal(crm.taskBoard(v,now-999)[0].overdue,true)
  }
})
test('legacy calendar value can be explicitly retained or corrected but not replaced with another bad day',()=>{
  const task=row('t-1','2025-02-29')
  const v={tasks:[task],people:[],orgs:[]}
  const edit=next_step_due=>after.taskFile(v,{...task,title:'Changed',at,next_step_due})[0].record
  assert.equal(edit(task.next_step_due).next_step_due,task.next_step_due)
  assert.equal(edit('2028-02-29').next_step_due,'2028-02-29')
  assert.throws(()=>edit('2028-02-30'),/real calendar day/)
  assert.equal(task.next_step_due,'2025-02-29')
})
test('a rejected draft does not consume an ID or replace an occupied one',async()=>{
  const v={tasks:[row('org-task0001','2028-02-29')],people:[],orgs:[]}
  const ask=next_step_due=>makeTaskTools({v,crm:after,owner:'Dev',now:()=>now})[0]
    .run({title:'Next review',next_step:'Pick a time',next_step_due})
  for(const day of ['1900-02-29','2028-02-30','2028-04-31','0000-01-01']){
    assert.match(await ask(day),/real calendar day/)
  }
  assert.equal((await ask('2028-03-02')).proposal.after.id,'org-task0002')
  assert.equal(v.tasks.length,1)
})
