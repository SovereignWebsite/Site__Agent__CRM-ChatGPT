import test from 'node:test'
import assert from 'node:assert/strict'
import {readTaskHistory} from './task-history.mjs'
import {importLog,exportLog} from './replay/crm/llm/agent.mjs'
import {importLog as webImport} from './replay/site/app/agent.mjs'

function fixture(){
  const task={kind:'task',path:'crm/tasks/org-task0002.json'}
  return exportLog([
    {type:'question',turn:1,text:'Synthetic A'},
    {type:'proposal',turn:1,proposal:task},
    {type:'proposal',turn:1,proposal:{kind:'navigation'}},
    {type:'proposal',turn:2,proposal:{...task}},
  ],{future:{revision:5},task_reviews:[
    {event_index:1,outcome:'previewed',source:'expired',history_only:true,extra:'opaque'},
    {event_index:3,outcome:'dismissed',source:'current',history_only:true}
  ]})
}
const read=data=>readTaskHistory(JSON.stringify(data),importLog)

test('same path, two turns, a separate navigation event and unknown properties',()=>{
  const text=' '+JSON.stringify(fixture(),null,2)+'\n'
  for (const reader of [importLog,webImport]){
    const view=readTaskHistory(text,reader)
    assert.deepEqual(view.tasks,[
      {eventIndex:1,turn:1,historyOnly:true,outcomeAtExport:'previewed',sourceAtExport:'expired'},
      {eventIndex:3,turn:2,historyOnly:true,outcomeAtExport:'dismissed',sourceAtExport:'current'}
    ])
    assert.equal(view.originalText(),text)
    assert.throws(()=>{view.tasks[0].sourceAtExport='current'},TypeError)
    assert.ok(!JSON.stringify(view.tasks).includes('org-task'))
  }
})
test('event-only round trip loses optional metadata and legacy records stay unknown',()=>{
  const log=fixture()
  const copy=exportLog(importLog(log))
  assert.deepEqual(copy.events,log.events)
  assert.equal(copy.task_reviews,undefined)
  const view=read(copy)
  assert.equal(view.annotated,false)
  assert.ok(view.tasks.every(t=>t.sourceAtExport==='untracked'&&t.outcomeAtExport==='unknown'))
})
test('empty log is distinct from missing events',()=>{
  assert.deepEqual(read(exportLog([])).tasks,[])
  assert.throws(()=>read({schema:'crm.agent-log/1'}))
})
test('an importer that filters an event can shift indexes onto another event',()=>{
  const log=fixture()
  log.events[0]=null
  const events=importLog(log)
  assert.equal(events[1].proposal.kind,'navigation')
  assert.throws(()=>read(log),/event sequence/)
})
test('a valid untracked web suggestion is still history only',()=>{
  const log=fixture()
  log.task_reviews[1].source='untracked'
  assert.equal(read(log).tasks[1].sourceAtExport,'untracked')
})
for(const [name,edit] of [
  ['missing review',j=>j.task_reviews.pop()],
  ['extra review',j=>j.task_reviews.push({...j.task_reviews[0]})],
  ['null list',j=>j.task_reviews=null],
  ['invalid event',j=>j.events[2]=false],
  ['duplicate index',j=>j.task_reviews[1].event_index=1],
  ['out-of-order reviews',j=>j.task_reviews.reverse()],
  ['points to navigation',j=>j.task_reviews[1].event_index=2],
  ['string index',j=>j.task_reviews[0].event_index='1'],
  ['invalid turn',j=>j.events[1].turn=0],
  ['actionable flag',j=>j.task_reviews[1].history_only=false],
  ['unknown outcome',j=>j.task_reviews[1].outcome='saved'],
  ['unknown source',j=>j.task_reviews[1].source='verified']
]){
  test('reject '+name,()=>{const log=fixture();edit(log);assert.throws(()=>read(log))})
}
