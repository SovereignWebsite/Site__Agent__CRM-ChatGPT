import assert from 'node:assert/strict'
import {createReviewer,examples} from './review.mjs'
const {orchard:a,harbour:b} = examples()
const original = JSON.stringify([a.readOrigin(),b.readOrigin(),a.readTarget(),b.readTarget()])
const p = JSON.parse(a.exportJSON()), q = JSON.parse(b.exportJSON())
assert.deepEqual({...p,operation:q.operation},q)
assert.notEqual(p.operation,q.operation)
assert.equal(a.readTarget().label,b.readTarget().label)
let checks=0
async function expect(state,proposal=p,origin=a.readOrigin,target=a.readTarget){
  let reads=0
  const reviewer=createReviewer({readOrigin:origin,readTarget(path){
    assert.equal(path,'crm/tasks/t1.json')
    reads++
    return target()
  }})
  const result=await reviewer.review(proposal)
  assert.equal(result.state,state)
  assert.equal(result.ready,state==='Ready for owner review')
  if(!result.ready)assert.deepEqual(Object.keys(result).sort(),['ready','state'])
  if(['Invalid proposal','Source unknown','Source record mismatch','Proposal mismatch'].includes(state))assert.equal(reads,0)
  checks++
}
const ready='Ready for owner review'
await expect(ready)
await expect(ready,q,b.readOrigin,b.readTarget)
await expect('Different dataset',p,a.readOrigin,b.readTarget)
await expect('Different dataset',q,b.readOrigin,a.readTarget)
await expect('Source unknown',p,()=>null)
await expect('Source unknown',p,()=>({...a.readOrigin(),datasetId:''}))
await expect('Destination unknown',p,a.readOrigin,()=>null)
await expect('Proposal mismatch',q,a.readOrigin,b.readTarget)
await expect('Proposal mismatch',{...p,reason:'Changed'})
await expect('Invalid proposal',{...p,datasetId:'fixture-24'})
await expect('Invalid proposal',{...p,operation:''})
await expect('Source record mismatch',p,()=>({...a.readOrigin(),path:'crm/tasks/t2.json'}))
await expect('Context unavailable',p,()=>{throw Error('unavailable')})
await expect('Context unavailable',p,a.readOrigin,()=>Promise.reject(Error('unavailable')))
await expect(ready,Object.fromEntries(Object.entries(p).reverse()))
const snapshot=(extra={},changed={})=>()=>({...a.readTarget(),...extra,task:{...a.readTarget().task,...changed}})
await expect('Different record',p,a.readOrigin,snapshot({path:'crm/tasks/t2.json'}))
await expect('Different record',p,a.readOrigin,snapshot({}, {id:'t2'}))
await expect('Record changed',p,a.readOrigin,snapshot({}, {owner:'Other'}))
await expect('Record changed',p,a.readOrigin,snapshot({}, {updated_at:'2026-12-16T01:01:00Z'}))
await expect('Record changed',p,a.readOrigin,snapshot({recordRevision:'v2'}))
await expect('Revision unavailable',p,a.readOrigin,snapshot({recordRevision:''}))
console.log('PASS',checks,'source, payload, task, owner and revision cases')

// Every check reads again. An earlier success cannot authorize a later change.
let current=a.readTarget
const gate=createReviewer({readOrigin:a.readOrigin,readTarget:()=>current()})
assert((await gate.review(p)).ready)
current=snapshot({recordRevision:'v2'})
assert.equal((await gate.review(p)).state,'Record changed')
current=b.readTarget
assert.equal((await gate.review(p)).state,'Different dataset')
const pending=Promise.withResolvers()
current=()=>pending.promise
const old=gate.review(p)
await Promise.resolve()
current=b.readTarget
assert.equal((await gate.review(p)).state,'Different dataset')
pending.resolve(a.readTarget())
assert.equal((await old).state,'Review superseded')
current=a.readTarget
const closing=gate.review(p)
gate.invalidate()
assert.equal((await closing).state,'Review superseded')
assert.equal(JSON.stringify([a.readOrigin(),b.readOrigin(),a.readTarget(),b.readTarget()]),original)
console.log('PASS recheck, replacement, late result, cancellation and unchanged fixtures')

// Run the embedded handlers offline. This is not a browser layout test.
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const script=readFileSync(new URL('./review.html',import.meta.url),'utf8').split('<script>')[1].split('</script>')[0]
assert(script.includes(createReviewer.toString()) && script.includes(examples.toString()))
const controls=new Map()
function getElementById(key){
  if(!controls.has(key))controls.set(key,{value:'0',dataset:{}})
  return controls.get(key)
}
await vm.runInNewContext(script,{document:{getElementById},structuredClone})
const statuses=['Source unknown','Different dataset',ready,'Record changed','Record changed','Proposal mismatch',ready]
for(const [i,state] of statuses.entries()){
  getElementById('scenario').value=String(i)
  await getElementById('scenario').onchange()
  assert.equal(getElementById('state').textContent,state)
  assert.equal(getElementById('result').dataset.ready,String(state===ready))
  await getElementById('again').onclick()
  assert.equal(getElementById('state').textContent,state)
  assert.deepEqual(JSON.parse(getElementById('json').textContent),i<5?p:q)
}
console.log('PASS seven offline examples and repeated checks')

// Replay the identical-edit finding on the pinned preview, when supplied.
// Each source fixture has its own capture closure. Nothing is inferred from
// the detached JSON, visible label, or operation string.
if(process.argv[2]){
  const {createHash,webcrypto}=await import('node:crypto')
  const html=readFileSync(process.argv[2],'utf8')
  assert.equal(createHash('sha256').update(html).digest('hex'),
    'ee4ef28437614f8e797d88aa750a60b5ee68fc1b1b058135a71e14455cb1855b')
  const draft=html.split('<script>')[1].split('</script>')[0]
  async function capture(key,source){
    const elements=new Map()
    function node(name){
      if(!elements.has(name))elements.set(name,{value:'',textContent:'',innerHTML:'',
        select(){},showModal(){},replaceChildren(){}})
      return elements.get(name)
    }
    node('#source').value=key
    node('#revision').value='00'
    const document={querySelector:node,querySelectorAll:()=>[]}
    await vm.runInNewContext(draft,{document,crypto:webcrypto})
    document.onclick({target:{closest:()=>({dataset:{id:'t1'}})}})
    for(const [field,value] of Object.entries({requester:'Design',newStage:'waiting',next:'Check layout',why:'Ready for review'})){
      node('#'+field).value=value
    }
    node('#change').oninput()
    node('#make').onclick()
    const bytes=node('#out').value
    const receipt={...source.readOrigin(),proposal:JSON.parse(bytes)}
    node('#make').onclick()
    assert.equal(node('#out').value,bytes)
    return {input:JSON.parse(bytes),readOrigin:()=>structuredClone(receipt)}
  }
  const orchard=await capture('a',a), harbour=await capture('b',b)
  const left=orchard.input,right=harbour.input
  assert.notEqual(left.operation,right.operation)
  assert.deepEqual({...left,operation:p.operation},p)
  assert.deepEqual({...right,operation:p.operation},p)
  await expect(ready,left,orchard.readOrigin,a.readTarget)
  await expect(ready,right,harbour.readOrigin,b.readTarget)
  await expect('Source unknown',left,()=>null)
  await expect('Different dataset',left,orchard.readOrigin,b.readTarget)
  await expect('Different dataset',right,harbour.readOrigin,a.readTarget)
  await expect('Proposal mismatch',right,orchard.readOrigin,a.readTarget)
  console.log('PASS pinned preview generated identical edits except operation. Both cross-dataset routes blocked.')
}
