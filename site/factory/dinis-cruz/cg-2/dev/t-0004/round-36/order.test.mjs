// Run against trusted local exports. Each case is synthetic and read-only.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const sample=JSON.parse(readFileSync('data.json')).files['crm/tasks/t-0043.json']
const now=Date.parse('2028-03-01T00:00:00Z')
function make(id,due,stage='waiting'){
  return {...sample,id,stage,rank:'keep',extra:{tag:id},
    ...(due===undefined?{}:{next_step_due:due})}
}
const rows=[
  make('a',undefined),make('b','2028-02-30'),make('c','2028-03-01'),
  make('d','2028-02-29'),make('e','9999-12-31'),make('f','0000-01-01')
]
const ids=tasks=>tasks.map(t=>t.id).join('')
function* permutations(xs){
  if(!xs.length){yield []; return}
  for(const x of xs)for(const rest of permutations(xs.filter(y=>y!==x)))yield [x,...rest]
}
for(const build of ['branch','revised','study']){
  const crm=await import('./'+build+'/crm/model/crm.mjs')
  const board=tasks=>crm.taskBoard({tasks},now)
  test(build+' · all 720 permutations, same order and values',()=>{
    const before=structuredClone(rows)
    let count=0
    for(const input of permutations(rows)){
      const original=ids(input)
      const out=board(input)
      assert.equal(ids(input),original)
      assert.equal(ids(out),build==='study'?'dceabf':'dfbcae')
      for(const item of out){
        const record=before.find(t=>t.id===item.id)
        assert.deepEqual(item,{...record,open:true,overdue:item.id==='d'})
      }
      count++
    }
    assert.equal(count,720)
    assert.deepEqual(rows,before)
  })
  test(build+' · stage order takes precedence, closed tasks stay closed',()=>{
    const tasks=crm.TASK_STAGES.map(({id},i)=>make(String(i),i%2?'2028-02-29':undefined,id))
    const out=board(tasks.slice().reverse())
    assert.equal(ids(out),'012345')
    assert.equal(ids(out.filter(x=>x.open)),'0123')
    assert.equal(ids(out.filter(x=>x.overdue)),'13')
  })
  test(build+' · real dates, ties, absent values and unknown fields',()=>{
    const group=[make('z','2028-03-01'),make('g','2028-03-01'),make('y','2028-03-02'),
      make('q',undefined),make('b',null),make('a','1969-12-31')]
    delete group[0].rank
    const result=board(group)
    assert.equal(ids(result),'agzybq')
    assert.ok(!Object.hasOwn(result[2],'rank'))
    assert.deepEqual(result[2].extra,{tag:'z'})
  })
  test(build+' · rejected drafts and corrections of old dates',async()=>{
    const {proposeTask}=await import('./'+build+'/crm/llm/tools.mjs')
    const v={tasks:[rows[1]],orgs:[],people:[]}
    for(const due of ['2028-02-30','1900-02-29','0000-01-01','2028-13-01']){
      const r=proposeTask(v,{title:'Review later',next_step:'Check calendar',next_step_due:due},
        {crm,owner:'Dev',by:'Design',now})
      assert.ok(!r.proposal)
      assert.match(r.error,/real calendar day/)
    }
    const [file]=crm.taskFile(v,{...rows[1],at:new Date(now).toISOString(),next_step_due:'2028-03-01'})
    assert.equal(file.record.next_step_due,'2028-03-01')
    assert.equal(v.tasks[0].next_step_due,'2028-02-30')
  })
}
