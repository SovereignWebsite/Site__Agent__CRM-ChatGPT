import assert from 'node:assert/strict'
import {one,fixture,builds} from './viewer.mjs'
import {digest,review,sandbox} from './owner.mjs'
import {checker,compare} from './check.mjs'
import * as main from './main.mjs'

const changes={
  exact:()=>{},
  owner:t=>{t.owner='Design'},
  next_step:t=>{t.next_step='Wait for review'},
  history:t=>{t.history[0].by='Design'}
}
let count=0
for(const build of Object.keys(builds))
for(const linked of [false,true])
for(const stored of ['crm','board'])
for(const current of ['crm','board']){
  const files=fixture(stored,current)
  const source='synthetic-local'
  const draft=await one(build,linked,files,'Choose pilot dates')
  assert.equal(draft.record.next_step,'Select two dates')
  const expected={source,base:digest(files),...draft}
  const before=JSON.stringify(expected)
  for(const [field,change] of Object.entries(changes)){
    // A separately reviewed competing create can have the same title and ID.
    const actual=structuredClone(draft)
    change(actual.record)
    assert.equal(actual.record.id,draft.record.id)
    assert.equal(actual.record.title,draft.record.title)
    assert.deepEqual(main.checkTask(main.readVault(files),actual.record),[])
    await sandbox(files,async(commit,reopen)=>{
      const response=await commit(files,[{draft:actual,receipt:review(files,actual)}])
      assert.deepEqual(response,['unknown'])
      let last
      const reader=checker(x=>{last=x})
      await reader.check(expected,async()=>{throw Error('offline')})
      assert.equal(last.state,'unknown')
      const snapshot=await reopen()
      assert.deepEqual(snapshot.ids,[draft.record.id])
      assert.deepEqual(snapshot.files,{...files,[actual.path]:JSON.stringify(actual.record)})
      assert.deepEqual(main.taskBoard(main.readVault(snapshot.files),Date.now()).map(t=>t.id),snapshot.ids)
      const {revision}=snapshot
      const entries=Object.entries(snapshot.files).map(([path,text])=>({path,text}))
      const evidence={source,independent:true,complete:true,fresh:true,revision,endRevision:revision,entries}
      await reader.check(expected,async()=>evidence)
      if(field==='exact')assert.deepEqual(last,{state:'match',revision})
      else assert.deepEqual(last,{state:'conflict',reason:'different record',fields:[field]})
      // Loss of any listed task, even a retained neighbour, prevents a match.
      const partial=structuredClone(evidence)
      delete partial.entries.find(e=>e.path.endsWith('/org-task0001.json')).text
      assert.equal(compare(expected,partial).state,'unknown')
      assert.equal(JSON.stringify(expected),before)
      assert.equal((await reopen()).revision,revision)
    })
    count++
  }
  console.log(build,linked?'linked':'standalone',stored,current,'PASS')
}
console.log(count,'lost replies checked')
