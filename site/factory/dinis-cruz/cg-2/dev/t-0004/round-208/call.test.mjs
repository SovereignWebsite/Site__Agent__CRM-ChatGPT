import {test} from 'node:test'
import assert from 'node:assert/strict'
import {changedSlots,tagDelta,changeSummary} from '../site/crud.mjs'
import {editCommentFiles} from '../model/crm.mjs'

const member='p-00000001',team='p-00000002',author='p-00000003'
const people=[{id:member,name:'Hidden member',type:'member'},
  {id:team,name:'Team',type:'team'},{id:author,name:'Sample',type:'agent'}]
const slots=['2027-01-07T12:00:45Z','2027-01-08T13:30:00Z']
const c={schema:'crm.comment/1',id:'c-call',on:{type:'task',id:'t-0043'},
  by:'Sample',by_id:author,at:'2026-12-16T09:00:00Z',kind:'call',text:'Discuss',
  call:{with:[member,team],slots},tagged:[member],x_evidence:{revision:'r2'}}
const v={people,comments:[c],tasks:[{id:'t-0043'}]}
const who={by:'Sample',by_id:author,at:'2027-01-02T12:00:00Z'}
const edit=patch=>editCommentFiles(v,c.id,patch,who)[0]
const input=(value,defaultValue='2027-01-07T12:00')=>({value,defaultValue})
const toggle=(value,checked)=>({value,checked,defaultChecked:!checked})

test('leaving the first minute untouched submits no slot change',()=>{
  for(const ctrl of [null,input('2027-01-07T12:00')]){
    const call_slots=changedSlots(slots,ctrl)
    assert.equal(call_slots,undefined)
    assert.throws(()=>edit({call_slots}),/nothing changed/)
  }
})
test('a new first time on an empty list uses UTC',()=>{
  const [value]=changedSlots(undefined,input('2027-01-01T12:15',''))
  assert.equal(new Date(value).toISOString(),'2027-01-01T12:15:00.000Z')
})
for(const value of ['','2027-01-09T15:45']){
  test((value?'replace':'remove')+' first slot and preserve the rest',()=>{
    const row=edit({call_slots:changedSlots(slots,input(value))}).record
    assert.deepEqual(row.call.slots,value?['2027-01-09T15:45:00Z',slots[1]]:[slots[1]])
    assert.deepEqual(row.history.at(-1).fields,['call.slots'])
    assert.equal(c.call.slots[0],'2027-01-07T12:00:45Z')
  })
}
test('a combined edit retains hidden people, exact times and evidence',()=>{
  const before=structuredClone(v)
  const f=edit({text:'New note',tagged:tagDelta(c.tagged,[toggle(team,true)]),
    call_with:tagDelta(c.call.with,[toggle(team,false)]),
    call_slots:changedSlots(slots,input('2027-01-07T12:00'))})
  const row=JSON.parse(f.text)
  assert.deepEqual(row.history[0].fields,['text','tagged','call.with'])
  assert.deepEqual(row,{...c,text:'New note',tagged:[member,team],call:{with:[member],slots},history:row.history})
  const preview=changeSummary(v,[f],'edit')
  assert.match(preview,/1 tag outside/)
  assert.match(preview,/1 participant outside/)
  assert.doesNotMatch(preview,/Hidden member|p-00000001/)
  assert.deepEqual(v,before)
})
test('only a hidden participant and no visible changes',()=>{
  const original={...c,call:{with:[member],slots}}
  const [f]=editCommentFiles({...v,comments:[original]},c.id,{text:'New note',
    call_with:tagDelta(original.call.with,[])},who)
  assert.deepEqual(f.record.call,original.call)
})
test('the model still rejects removal of every call participant',()=>{
  assert.throws(()=>edit({call_with:[]}),/call needs/)
})
test('a different person cannot edit the stored comment',()=>{
  assert.throws(()=>editCommentFiles(v,c.id,{text:'Changed'},{...who,by_id:team}),/author|wrote|own/i)
})
