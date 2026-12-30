import assert from 'node:assert/strict'
import {readback} from './readback.mjs'

const encode = task => JSON.stringify(task,null,2)+'\n'
const clone = x => structuredClone(x)

export async function check(prepared, adapter) {
  const {expected,candidate} = prepared
  const entry = candidate.history.at(-1)
  const p = entry.proposal
  const pull = task => ({datasetId:expected.datasetId,path:expected.path,
    recordRevision:'v2',recordText:encode(task)})
  const good = pull(candidate)
  const alter = fn => {
    const task = clone(candidate)
    fn(task,task.history.at(-1))
    return pull(task)
  }
  const conflict = clone(entry)
  conflict.proposal.reason += ' changed'
  const cases = [
    ['Recorded in this copy', good,'single'],
    ['Unverified', null],
    ['Unverified', {...good,recordText:expected.recordText}],
    ['Unverified', {...good,recordText:'{'}],
    ['Unverified', {...good,recordRevision:''}],
    ['Unverified', {...good,datasetId:'another'}],
    ['Unverified', {...good,path:'other'}],
    ['Unverified', alter(t=>t.id='other')],
    ['Review changes', {...good,recordRevision:expected.recordRevision}],
    ['Review changes', {...good,recordText:good.recordText+' '}],
    ['Review changes', alter(t=>t.x_evidence.revision='r3')],
    ['Review changes', alter(t=>t.history.pop())],
    ['Review history', alter(t=>delete t.history)],
    ['Review history', alter((t,h)=>h.proposal.reason+=' changed'),'reason changed'],
    ['Review history', alter((t,h)=>h.proposal.extra=true)],
    ['Review history', alter((t,h)=>h.by='Other')],
    ['Review history', alter((t,h)=>t.history.push(clone(h))),'duplicate'],
    ['Review history', alter(t=>t.history.push(conflict)),'conflict last'],
    ['Review history', alter(t=>t.history.splice(-1,0,conflict)),'conflict first']
  ]
  const before = clone({prepared,cases})
  for (const [want,snapshot] of cases) {
    assert.equal(readback(prepared,snapshot),want)
    assert.equal(readback(clone(prepared),clone(snapshot)),want)
  }
  assert.deepEqual({prepared,cases},before)

  if (adapter) {
    // Exercise both pilot history decisions with writes forbidden.
    let attempts = 0
    for (const [name,verified,replay] of [
      ['single',true,'already recorded'],
      ['reason changed',false,'operation conflict'],
      ['duplicate',true,'already recorded'],
      ['conflict last',true,'already recorded'],
      ['conflict first',true,'operation conflict']
    ]) {
      const [decision, snapshot] = cases.find(c=>c[2]===name)
      const row = JSON.parse(snapshot.recordText)
      const verdict = await adapter.verify(async()=>clone(row),p)
      assert.equal(verdict,verified?'recorded in pulled history':'unverified')
      const status = await adapter.apply({
        actor:p.owner,writable:true,
        latest:async()=>({record:clone(row),version:'v2'}),
        compareAndSwap:async()=>{attempts++;return false}
      },p,entry.at).catch(e=>e.message)
      assert.equal(status,replay)
      console.log(name,verdict,status,'=>',decision)
    }
    assert.equal(attempts,0)
  }
  console.log('PASS',expected.path,cases.length,'read-back cases twice')
}
