// Tests against disposable Tool builds. No host or write calls.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as before from './joint/crm/model/crm.mjs'
import * as after from './checked/crm/model/crm.mjs'
const task=(id,day,stage='working')=>({id,stage,next_step_due:day,extra:{preserve:false}})
const late=(model,t,now)=>model.taskBoard({tasks:[t]},now)[0].overdue
for(const day of ['1969-12-31','2000-02-29','2028-02-29','2028-03-31','2100-02-28','9999-12-31']){
  test(day+' remains due through every millisecond of its final second',()=>{
    const t=task('t-1',day)
    const last=Date.parse(day+'T23:59:59.000Z')
    let changed=0
    for(let ms=0;ms<1000;ms++){
      const was=late(before,t,last+ms)
      const now=late(after,t,last+ms)
      assert.equal(was,ms>0)
      assert.equal(now,false)
      if(was!==now)changed++
    }
    assert.equal(changed,999)
    assert.equal(late(after,t,last+1000),true)
    assert.equal(late(after,{...t,stage:'done'},last+1000),false)
  })
}
test('unchanged order for valid deadlines across stage boundaries and ties',()=>{
  const dates=[undefined,'2028-02-28','2028-02-29','2028-02-29','2028-03-01']
  const tasks=before.TASK_STAGES.flatMap(({id})=>dates.map((day,i)=>task(id+'-'+i,day,id)))
  const original=structuredClone(tasks)
  const midnight=Date.parse('2028-03-01T00:00:00Z')
  for(const offset of [-1001,-1000,-999,-1,0,1]){
    const stamp=midnight+offset
    const old=before.taskBoard({tasks},stamp)
    const current=after.taskBoard({tasks},stamp)
    const expected=old.map(row=>row.open&&row.next_step_due==='2028-02-29'&&offset<0
      ? {...row,overdue:false} : row)
    assert.deepEqual(current,expected)
  }
  assert.deepEqual(tasks,original)
})
test('the fractional fix alone retains existing legacy date rollover',()=>{
  const t=task('legacy','2025-02-29')
  const stamp=Date.parse('2025-03-02T00:00:00Z')
  assert.equal(late(before,t,stamp),true)
  assert.equal(late(after,t,stamp),true)
  assert.ok(Number.isNaN(after.taskDueEnd(t.next_step_due)))
})
