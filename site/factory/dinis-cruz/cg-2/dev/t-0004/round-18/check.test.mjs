import {test} from 'node:test'
import assert from 'node:assert/strict'
import {checker,compare} from './check.mjs'

const record={schema:'crm.task/1',id:'org-task0002',title:'Choose dates',owner:'Dev',stage:'asked',
  next_step:'Select two dates',updated_at:'2026-12-17T09:00:00Z',history:[{by:'Dev',stage:'asked',at:'2026-12-17T09:00:00Z'}]}
const source='sample'
const path='board/tasks/org-task0002.json'
const review={source,base:'r8',record,path}
const read={source,revision:'r9',endRevision:'r9',fresh:true,complete:true,independent:true,
  entries:[{path,text:JSON.stringify(record)}]}
function state(overrides){return compare(review,{...read,...overrides}).state}
for(const [label,change] of Object.entries({
  'other source':{source:'other'},'writer cache':{independent:false},'no freshness':{fresh:undefined},
  'stale read':{revision:'r8',endRevision:'r8'},'revision moved':{endRevision:'r10'},
  'listing cut off':{complete:false},'empty read':{entries:[]},'broken JSON':{entries:[{path,text:'{'}]},
  'failed read':{entries:[{path}]},'repeated listing':{entries:read.entries.concat(read.entries)},
  'identity differs':{entries:[{path,text:JSON.stringify({...record,id:'other'})}]}
}))test(label,()=>assert.equal(state(change),'unknown'))
test('both layouts and moved path',()=>{
  const other={...read.entries[0],path:path.replace('board/','crm/')}
  assert.equal(state({entries:[other]}),'conflict')
  assert.equal(state({entries:[...read.entries,other]}),'conflict')
})
test('JSON key order, whitespace and nested evidence do not change a task',()=>{
  const text=JSON.stringify(Object.fromEntries(Object.entries(record).reverse()),null,2)
  assert.equal(state({entries:[{path,text},{path:'board/tasks/org-task0002/evidence/sample.json'}]}),'match')
})
test('unknown fields, absence, null, history and timestamp changes count',()=>{
  for(const change of [{extra:false},{next_step:undefined},{next_step:null},
    {history:[...record.history,...record.history]},{updated_at:'2026-12-17T09:01:00Z'}])
    assert.equal(state({entries:[{path,text:JSON.stringify({...record,...change})}]}),'conflict')
})
test('a late match cannot replace a newer conflict or follow a reset',async()=>{
  for(const clear of [true,false]){
    let shown
    const reader=checker(x=>{shown=x})
    const pending=Promise.withResolvers()
    const old=reader.check(review,()=>pending.promise)
    if(clear)reader.clear()
    else await reader.check({...review,record:{...record,owner:'Design'}},async()=>read)
    assert.equal(shown.state,clear?'unknown':'conflict')
    const before=shown
    pending.resolve(read)
    await old
    assert.equal(shown,before)
  }
})
