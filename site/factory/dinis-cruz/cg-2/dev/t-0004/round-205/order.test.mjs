// Run on the disposable ordered model with Tool's unchanged Kanban module.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {taskBoard,TASK_STAGES} from '../model/crm.mjs'
import {columns,card} from '../site/tasks-board.mjs'

const now=Date.parse('2027-01-02T12:00:00Z')
const task=(id,day,stage='waiting')=>({id,title:id,stage,due:'preserve extension',
  ...(day===undefined?{}:{next_step_due:day})})
const ids=rows=>rows.map(t=>t.id)

test('valid days precede unknown days within a stage, including the last supported year',()=>{
  const tasks=[task('a'),task('b','2025-02-29'),task('c',null),task('d','0000-01-01'),
    task('e','9999-12-31'),task('f','2028-02-29'),task('g','2027-01-02'),
    task('h','2027-01-02'),task('i','2024-02-29'),task('j','0001-01-01')]
  const original=structuredClone(tasks)
  for(const input of [tasks,[...tasks].reverse()]){
    const rows=taskBoard({tasks:input},now)
    assert.deepEqual(ids(rows),['j','i','g','h','f','e','a','b','c','d'])
    for(const row of rows) assert.deepEqual(row,{
      ...original.find(t=>t.id===row.id),open:true,overdue:['i','j'].includes(row.id)})
  }
  assert.deepEqual(tasks,original)
})

test('open and stage order take priority, closed tasks stay closed',()=>{
  const tasks=[task('a','2026-01-01','parked'),task('b','2026-01-01','done'),
    task('c','2026-01-01'),task('d','2025-02-29','asked')]
  assert.deepEqual(taskBoard({tasks},now).map(t=>[t.id,t.open,t.overdue]),
    [['d',true,false],['c',true,true],['b',false,false],['a',false,false]])
})

for(const bad of ['0000-01-01','2025-02-29']){
  test('known difference in unchanged Kanban order and overdue markup for '+bad,()=>{
    const tasks=[task('real','2027-01-02'),task('invalid',bad)]
    const rows=taskBoard({tasks},now)
    assert.deepEqual(ids(rows),['real','invalid'])
    assert.equal(rows[1].overdue,false)
    const waiting=columns(rows,TASK_STAGES).find(c=>c.id==='waiting')
    assert.deepEqual(ids(waiting.tasks),['invalid','real'])
    const html=card(waiting.tasks[0],TASK_STAGES,{esc:String,today:'2027-01-02'})
    assert.match(html,/kb-overdue/)
  })
}
