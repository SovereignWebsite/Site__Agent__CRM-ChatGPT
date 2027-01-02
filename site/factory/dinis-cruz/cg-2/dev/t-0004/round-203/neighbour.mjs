import assert from 'node:assert/strict'
import {example} from './example.mjs'
import {reviewCopy} from './review-copy.mjs'
import {verifyRead} from './verify-read.mjs'
import {verifyRead as previous} from '../round-191/verify-read.mjs'

for(const root of ['crm','board']) for(const stage of ['waiting','done']){
  const host=example(root,stage)
  const {path,datasetId,snapshot}=host.current
  const other=root+'/tasks/t-0043.json'
  const review=await reviewCopy(host)
  const saved=review.saveCopy(host,review.preview)
  assert.equal(saved.state,'Pending verification')
  const before=structuredClone(saved.files)
  const observed={path,datasetId,recordRevision:'v2'}
  const files={...before}
  const reads=[]
  const vfs={
    async list(){return Object.keys(files).reverse().map(path=>({path}))},
    async readText(name){reads.push(name);return files[name]}
  }
  const read=(check=saved.check)=>verifyRead(vfs,observed,check,saved.reviewedPaths,
    saved.reviewedManifest,saved.reviewedOthers)
  const premature=()=>assert.fail('Premature receipt')
  const original=before[other]
  files[other]=original.replace('r2','r3')
  const old=await previous(vfs,observed,saved.check,saved.reviewedPaths,saved.reviewedManifest)
  assert.equal(old.report.recordedStage,stage)
  assert.equal(old.total,2)
  assert.ok(Object.isFrozen(saved.reviewedOthers))
  snapshot.files[other]=files[other]
  assert.equal(saved.reviewedOthers[other],original)
  assert.deepEqual(await verifyRead(vfs,observed,premature,saved.reviewedPaths,
    saved.reviewedManifest),{state:'unverified'})
  for(const edit of [
    t=>t.x_evidence.revision='r3', t=>t.next_step+='!',
    t=>t.x_flags[3].note='two spaces', t=>t.history[0].x_revision='r0',
    t=>t.x_flags.reverse(),t=>t.x_extra=false
  ]){
    const changed=JSON.parse(original)
    edit(changed)
    files[other]=JSON.stringify(changed)
    assert.deepEqual(await read(),{state:'neighbour-changed',path:other})
  }
  files[path]=before[path].replace('r2','r3')
  const both=await read()
  assert.equal(both.state,'neighbour-changed')
  assert.equal(both.report.state,'Review changes')
  assert.ok(!Object.hasOwn(both.report,'recordedStage'))
  files[other]='{'
  assert.deepEqual(await read(premature),{state:'incomplete'})
  files[other]=JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(original)).reverse()))
  files[path]=before[path].replace('r2','r3')
  const stale=await read()
  assert.equal(stale.report.state,'Review changes')
  assert.ok(stale.report.evidenceChanged && !Object.hasOwn(stale.report,'recordedStage'))
  files[path]=before[path]
  reads.length=0
  const restored=await read()
  assert.deepEqual(reads.sort(),Object.keys(before).sort())
  assert.equal(restored.report.recordedStage,stage)
  assert.equal(restored.total,2)
  assert.equal(restored.report.entries,1)
  assert.deepEqual(saved.files,before)
  assert.deepEqual(review.saveCopy(host,review.preview),{state:'Review expired'})
  console.log('PASS',root,stage,'previous receipt reproduced, six neighbour changes blocked, stale target declined, fresh read confirmed once')
}
