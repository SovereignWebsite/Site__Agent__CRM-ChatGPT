import assert from 'node:assert/strict'
import {readVault,taskPath,BOARD_LAYOUT} from './crm.mjs'
import {example} from './example.mjs'
import {reviewCopy} from './review-copy.mjs'
import {verifyRead} from './verify-read.mjs'
import {verifyRead as previous} from '../round-187/verify-read.mjs'

for(const root of ['board','crm']) for(const stage of ['done','waiting']){
  const host=example(root,stage)
  const review=await reviewCopy(host)
  const saved=review.saveCopy(host,review.preview)
  const {path,datasetId}=host.current
  const observed={path,datasetId,recordRevision:'v2'}
  const before=structuredClone(saved.files)
  const manifest='manifest.json'
  const original=before[manifest]
  const flipped=root==='board'?'{}':JSON.stringify({layout:BOARD_LAYOUT})
  const files={...before}
  const reads=[]
  const vfs={
    list:async()=>Object.keys(files).map(path=>({path})),
    readText:async p=>{reads.push(p);return files[p]}
  }
  const verify=()=>verifyRead(vfs,observed,saved.check,saved.reviewedPaths,saved.reviewedManifest)
  const destination=()=>taskPath(readVault(files),'t-0044')
  const expected=root+'/tasks/t-0044.json'
  assert.equal(destination(),expected)
  for(const value of [undefined,flipped]){
    if(value===undefined) delete files[manifest]
    else files[manifest]=value
    assert.equal(taskPath(readVault(files),'t-0042'),path)
    const old=await previous(vfs,observed,saved.check,saved.reviewedPaths)
    assert.equal(old.total,2)
    assert.equal(old.report.recordedStage,stage)
    assert.ok(!Object.hasOwn(old,'layout'))
    assert.equal(destination(),value===undefined || root==='board'?'crm/tasks/t-0044.json':'board/tasks/t-0044.json')
    console.log('CONTROL',stage,value===undefined?'missing':'changed',expected,'->',destination())
  }
  if(process.argv.includes('--control')) continue
  host.current.snapshot.files[manifest]=flipped
  assert.equal(saved.reviewedManifest,original)
  for(const [value,state] of [[undefined,'missing'],[flipped,'changed'],['{"layout":"future/2"}','unknown'],['{"layout":null}','unknown']]){
    if(value===undefined) delete files[manifest]
    else files[manifest]=value
    for(let i=0;i<2;i++){
      const result=await verify()
      assert.equal(result.total,2)
      assert.equal(result.report.recordedStage,stage)
      assert.deepEqual(result.layout,{state})
    }
    files[manifest]=original
    reads.length=0
    const retry=await verify()
    assert.deepEqual(reads.sort(),Object.keys(before).sort())
    assert.deepEqual(retry.layout,{state:'matched',folder:root+'/tasks/'})
    assert.equal(retry.report.entries,1)
    assert.equal(destination(),expected)
  }
  files[manifest]=JSON.stringify({title:'Synthetic copy',...JSON.parse(original)},null,2)
  assert.equal((await verify()).layout.state,'matched')
  assert.equal((await verifyRead(vfs,observed,saved.check,saved.reviewedPaths)).layout.state,'unknown')
  files[manifest]='{'
  assert.deepEqual(await verify(),{state:'incomplete'})
  files[manifest]=original
  files[path]=files[path].replace('r2','r3')
  const stale=await verify()
  assert.equal(stale.report.state,'Review changes')
  assert.ok(!stale.report.recordedStage)
  assert.deepEqual(saved.files,before)
  assert.deepEqual(review.saveCopy(host,review.preview),{state:'Review expired'})
  console.log('PASS',root,stage,'four layout warnings, repeat and full recovery, changed evidence, one save')
}
