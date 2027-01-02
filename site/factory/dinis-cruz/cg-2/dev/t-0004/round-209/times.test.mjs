import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validProposal,changedSlots} from '../site/crud.mjs'
import {commentsSection} from '../site/followup.mjs'

const alternatives=['2027-01-08T13:30:00.750Z','2027-01-08T13:30:40.125Z']
const slots=['2027-02-29T12:00:45Z',...alternatives]
test('calendar dates, clock ranges and stored precision',()=>{
  for(const iso of [slots[0],'0000-01-01T12:00:00Z','2027-12-01T24:00:00Z',
    '2028-02-29T23:60:00Z','2028-02-29T23:59:60Z',null,''])
    assert.equal(validProposal(iso),false)
  for(const iso of ['2028-02-29T23:59:59.123456789Z',...alternatives])
    assert.equal(validProposal(iso),true)
})
test('a sanitised input cannot drop an invalid first time',()=>{
  for(const defaultValue of ['',slots[0].slice(0,19)])
    assert.equal(changedSlots(slots,{value:'',defaultValue}),undefined)
})
test('an explicit replacement leaves both alternatives intact',()=>{
  const value='2028-02-29T12:00:45'
  assert.deepEqual(changedSlots(slots,{value,defaultValue:''}),[value+'.000Z',...alternatives])
})
test('deliberately clearing a valid time still works',()=>{
  assert.deepEqual(changedSlots(alternatives,{value:'',defaultValue:'2027-01-08T13:30'}),alternatives.slice(1))
})
test('the note shows the original value and explains how to keep it',()=>{
  const pid='p-00000003'
  const c={id:'c-call',kind:'call',on:{type:'task',id:'t-0043'},text:'Sample',by_id:pid,
    by:'Sample',at:'2026-12-16T09:00:00Z',call:{with:[pid],slots}}
  const v={comments:[c],people:[{id:pid,type:'agent',name:'Sample'}]}
  const html=commentsSection(v,'task',c.on.id,{canEdit:true,who:{pid}})
  assert.match(html,/name="ce-slot"[^>]*value="" aria-describedby="ce-times-c-call"/)
  assert.match(html,/id="ce-times-c-call".*Leave blank to keep 2027-02-29 12:00:45 UTC.*13:30:00\.750 UTC.*13:30:40\.125 UTC/)
})
