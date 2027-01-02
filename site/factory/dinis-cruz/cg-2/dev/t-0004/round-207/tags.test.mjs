import test from 'node:test'
import assert from 'node:assert/strict'
import {taskEditSection,taskTagDelta} from '../site/crud.mjs'
import {editTaskFiles,taggedIn,checkTask} from '../model/crm.mjs'

const member='p-00000001',team='p-00000002',agent='p-00000003'
const people=[{id:member,type:'member',name:'Outside list'},
  {id:team,type:'team',name:'Sample team'}, {id:agent,type:'agent',name:'Sample agent'}]
const task={id:'t-0043',title:'Sample',schema:'crm.task/1',stage:'waiting',owner:'Dev',
  tagged:[member,team],updated_at:'2027-01-01T12:00:00Z',x_evidence:{revision:'r2'}}
const v={people,tasks:[task]}
const box=(value,defaultChecked,checked)=>({value,defaultChecked,checked})
const remove=box(team,true,false),add=box(agent,false,true)
const who={at:'2027-01-02T12:00:00Z',by:'Sample'}

test('only eligible people appear and the form explains retained tags',()=>{
  assert.deepEqual(checkTask(v,task),[])
  const html=taskEditSection(v,task)
  assert.match(html,/tags outside this list/)
  assert.ok(!html.includes(member) && !html.includes('Outside list'))
  for(const id of [team,agent]) assert.ok(html.includes(id))
  const before=taskEditSection({people:people.slice(0,1)},{...task,tagged:[member]})
  assert.ok(before.includes(member) && !before.includes('tags outside'))
})
test('no effective checkbox changes leave the tag field out of the patch',()=>{
  for(const boxes of [[],[box(team,true,true),box(agent,false,false)]]){
    const tagged=taskTagDelta(task.tagged,boxes)
    assert.equal(tagged,undefined)
    assert.throws(()=>editTaskFiles(v,task.id,{tagged},who),/nothing changed/)
  }
})
for(const [label,boxes,expected] of [['add',[add],[member,team,agent]],
    ['remove',[remove],[member]],['swap',[remove,add],[member,agent]]]){
  test(label+' applies only to visible tags',()=>{
    const copy=structuredClone(v)
    const tagged=taskTagDelta(task.tagged,boxes)
    const [file]=editTaskFiles(v,task.id,{tagged},who)
    const row=JSON.parse(file.text)
    assert.deepEqual(row.tagged,expected)
    assert.deepEqual(row.history.at(-1).fields,['tagged'])
    assert.deepEqual(row.x_evidence,task.x_evidence)
    for(const {id} of people) assert.equal(taggedIn({tasks:[row]},id).length,Number(expected.includes(id)))
    assert.deepEqual(v,copy)
  })
}
test('clear the last visible tag when no others are stored',()=>{
  const tasks=[{...task,tagged:[team]}]
  const tagged=taskTagDelta(tasks[0].tagged,[remove])
  assert.deepEqual(tagged,[])
  const [file]=editTaskFiles({...v,tasks},task.id,{tagged},who)
  assert.ok(!Object.hasOwn(JSON.parse(file.text),'tagged'))
})
