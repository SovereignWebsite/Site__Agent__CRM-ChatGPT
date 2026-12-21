import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as current from './dates/crm/model/crm.mjs'
import * as revised from './revised/crm/model/crm.mjs'
import {proposeTask} from './dates/crm/llm/tools.mjs'
import {reviewDeadlines} from './review-deadlines.mjs'
import {validTaskDay} from './task-day.mjs'

const at='2028-03-01T00:00:00Z'
const manifest={schema:'crm.vault/1',layout:'board/1',synthetic:true}
const opened={scope:'local/branch',load:'base',complete:true,entries:[
  {path:'manifest.json',body:JSON.stringify(manifest),revision:'r1'}
]}
const fresh={...structuredClone(opened),load:'second'}
const {proposal:p}=proposeTask(current.readVault({'manifest.json':JSON.stringify(manifest)}),
  {title:'Synthetic task',owner:'Dev',next_step:'Review dates'},{crm:current,now:Date.parse(at)})
const copy=(next_step_due,fields={})=>p.path+'\n'+JSON.stringify({...p.after,next_step_due,...fields})
const invalid=copy('2025-02-29'),valid=copy('2028-02-29')
const clear='no overlap · IDs unreserved'
const hold='review required'

test('calendar parity for every day number across leap and century boundaries',()=>{
  for(const year of [1,99,1900,2000,2025,2028,2100,9999]){
    const leap=year%4===0&&(year%100!==0||year%400===0)
    const lengths=[0,31,leap?29:28,31,30,31,30,31,31,30,31,30,31,0]
    for(let month=0;month<=13;month++)for(let day=0;day<=32;day++){
      const iso=[String(year).padStart(4,'0'),String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-')
      const expected=day>0&&day<=lengths[month]
      assert.equal(validTaskDay(iso),expected,iso)
      assert.equal(Number.isFinite(revised.taskDueEnd(iso)),expected,iso)
    }
  }
})
test('compare the final fraction of the day and same-stage ordering',()=>{
  const due={...p.after,next_step_due:'2028-02-29'}
  const other={...p.after,id:'a',next_step_due:'2025-02-29'}
  const v={tasks:[due,other]}
  const ids=crm=>crm.taskBoard(v,Date.parse(at)-1).map(t=>[t.id,t.overdue])
  assert.deepEqual(ids(current),[['a',true],[due.id,true]])
  assert.deepEqual(ids(revised),[[due.id,false],['a',false]])
  assert.equal(revised.taskBoard(v,Date.parse(at))[0].overdue,true)
  assert.equal(other.next_step_due,'2025-02-29')
})
for(const [name,crm] of [['dates',current],['revised',revised]]){
  function check(label,copies,state,days,changes={},extra=()=>{}){
    test(name+' '+label,()=>{
      const later={...structuredClone(fresh),...changes}
      const before=structuredClone({copies,opened,later})
      const result=reviewDeadlines(crm,copies,opened,later)
      assert.deepEqual({copies,opened,later},before)
      assert.equal(result.state,state)
      assert.deepEqual(result.items.map(i=>i.deadline),days)
      assert.doesNotMatch(JSON.stringify(result),/Synthetic task|org-task|2025-02-29/)
      extra(result.items)
    })
  }
  check('no deadline',[copy(undefined)],clear,['undated'])
  check('leap day',[valid],clear,['calendar day'])
  check('invalid leap day',[invalid],hold,['check due date'])
  check('missing next step',[copy('2028-03-01',{next_step:'  '})],hold,['check next step'])
  check('wrong type',[copy(['2028-03-01'])],hold,['check due date'])
  check('conflict survives warning',[valid,invalid],hold,['calendar day','check due date'],{},
    items=>assert.ok(items.every(i=>i.overlap==='competing drafts')))
  check('bad text',[invalid,'bad'],'unverified',['check due date','unknown'])
  check('incomplete',[invalid],'unverified',['check due date'],{complete:false})
  check('same snapshot',[invalid],'unverified',['check due date'],{load:'base'})
  check('changed revision',[valid],hold,['calendar day'],{entries:[{...opened.entries[0],revision:'r2'}]},
    items=>assert.equal(items[0].snapshot,'revision changed or lost'))
  for(const deleted of [true,false]){
    const record={...p.after,...(deleted?{deleted:{at,by:'Dev'}}:{})}
    check('occupied or restorable '+deleted,[invalid],hold,['check due date'],
      {entries:[...fresh.entries,{path:p.path.replace('board/','crm/'),body:JSON.stringify(record)}]},
      items=>assert.equal(items[0].snapshot,deleted?'restorable ID':'occupied ID'))
  }
}
