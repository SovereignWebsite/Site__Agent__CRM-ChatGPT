import assert from 'node:assert/strict'
import {example} from './example.mjs'
import {reviewCopy} from './review-copy.mjs'
import {verifyRead} from './verify-read.mjs'
import {verifyRead as previous} from '../round-186/verify-read.mjs'

for(const root of ['crm','board']) for(const stage of ['waiting','done']){
  const host=example(root,stage)
  const {path,datasetId,snapshot}=host.current
  const other=root+'/tasks/t-0043.json'
  const added=root+'/tasks/t-0044.json'
  const review=await reviewCopy(host)
  const saved=review.saveCopy(host,review.preview)
  const before=structuredClone(saved.files)
  const observed={path,datasetId,recordRevision:'v2'}
  assert.ok(Object.isFrozen(saved.reviewedPaths))
  assert.deepEqual(saved.reviewedPaths,snapshot.list)
  // A later host listing must not redefine what the user reviewed.
  snapshot.list.splice(snapshot.list.indexOf(other),1)
  const files={...before,[added]:before[other].replace('t-0043','t-0044')}
  const source=(...names)=>({
    list:async()=>['manifest.json',...names].map(path=>({path})),
    readText:async name=>files[name]
  })
  const omitted=source(path), replaced=source(path,added), extra=source(path,other,added)
  for(const [vfs,total] of [[omitted,1],[replaced,2],[extra,3]]){
    const old=await previous(vfs,observed,saved.check)
    assert.equal(old.total,total)
    assert.equal(old.report.recordedStage,stage)
  }
  const premature=()=>assert.fail('unverified listing reached receipt')
  for(const vfs of [omitted,omitted,replaced,extra]){
    assert.deepEqual(await verifyRead(vfs,observed,premature,saved.reviewedPaths),
      {state:'listing-changed'})
  }
  const restored=source('subvaults/ui/index.html',other,path,'crm-ui-fallback/index.html')
  assert.deepEqual(await verifyRead(restored,observed,premature),{state:'unverified'})
  const retry=()=>verifyRead(restored,observed,saved.check,saved.reviewedPaths)
  files[path]=before[path].replace('r2','r3')
  const changed=await retry()
  assert.equal(changed.report.state,'Review changes')
  assert.ok(changed.report.evidenceChanged && !Object.hasOwn(changed.report,'recordedStage'))
  files[path]=before[path]
  const checked=await retry()
  assert.equal(checked.total,2)
  assert.equal(checked.report.recordedStage,stage)
  assert.equal(checked.report.entries,1)
  assert.deepEqual(saved.files,before)
  assert.deepEqual(review.saveCopy(host,review.preview),{state:'Review expired'})
  console.log('PASS',root,stage,'omission, repeat, replacement and addition blocked, r3 declined, reordered retry confirmed once')
}
