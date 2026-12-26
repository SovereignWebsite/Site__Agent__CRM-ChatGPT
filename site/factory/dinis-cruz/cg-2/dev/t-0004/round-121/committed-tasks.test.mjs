import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {captureTask,previewCaptured,taskCoverage} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'
import {copy} from './copies.mjs'
import {committedTasks,localHead} from './committed-tasks.mjs'

function history(suffix='aaaaaaaaaaaa') {
  const id = 'obj-cas-imm-'+suffix
  return {schema:'history_log_v1',commit_count:1,to_commit:id,commits:[{commit_id:id}]}
}
test('use a consistent full local head or withhold the snapshot',()=>{
  assert.equal(localHead(history()),history().to_commit)
  for (const log of [null,{},history(''),history('old'),history('aaaaaaaaaaaa '),
    {...history(),schema:'other'},{...history(),commit_count:0},{...history(),commits:[]},
    {...history(),commits:[{},{}]},{...history(),commits:history('bbbbbbbbbbbb').commits}])
    assert.throws(()=>localHead(log))
})
for (const root of ['crm','board']) {
  const seed = copy(root)
  const {path,other,files} = seed
  function reader(changes={}) {
    return {id:'alpha001',history:async()=>history(),list:async()=>[path,other],
      readText:async p=>files[p],...changes}
  }
  const load = r=>committedTasks(crm,r,root)
  test(root+' a mixed pair can look current even when both proposals are stale',async()=>{
    const id='alpha001'
    const base=captureTask(crm,id,seed,path)
    const drafts=['Confirm Monday','Confirm Friday'].map(title=>{
      const d=previewCaptured(crm,id,seed,base,{...seed.request,title})
      return JSON.stringify({...d,baseText:base.baseText},null,2)+'\n'
    })
    const compare=s=>drafts.map(d=>checkDownload(crm,id,s,d))
    const observed={}
    let moved=false
    const r=reader({
      history:()=>moved?history('bbbbbbbbbbbb'):history(),
      readText:key=>{
        observed[key]=moved?files[key].replace('r2','r3'):files[key]
        moved=true
        return observed[key]
      }
    })
    assert.deepEqual(await load(r),{state:'changed'})
    const mixed={id,list:seed.list,files:observed}
    assert.equal(taskCoverage(crm,mixed).state,'complete')
    assert.equal(taskCoverage(crm,mixed).open,2)
    assert.deepEqual(compare(mixed),['same base','same base'])
    assert.deepEqual(compare((await load(r)).snapshot),['source changed','source changed'])
  })
  test(root+' never exposes counts or a draft source when a read fails',async()=>{
    for (const missing of [[path],[other],[path,other]]) {
      const r=reader({readText:async p=>missing.includes(p)?null:files[p]})
      assert.deepEqual(await load(r),{state:'incomplete'})
      r.readText=async p=>{if(missing.includes(p))throw Error('failed read');return files[p]}
      assert.deepEqual(await load(r),{state:'unavailable'})
    }
    assert.deepEqual(await load(reader({readText:()=>'{'})),{state:'incomplete'})
  })
  test(root+' a stable empty listing differs from a failed or moving listing',async()=>{
    const empty=await load(reader({list:()=>[]}))
    assert.equal(empty.state,'empty')
    assert.equal(empty.open,0)
    for(const list of [()=>null,()=>{throw Error()}])
      assert.deepEqual(await load(reader({list})),{state:'unavailable'})
    let moved=false
    const r=reader({history:()=>moved?history('bbbbbbbbbbbb'):history(),list:()=>{moved=true;return []}})
    assert.deepEqual(await load(r),{state:'changed'})
  })
  test(root+' reject ambiguous paths before reading any task',async()=>{
    let reads=0
    for(const paths of [[path,path],[other,null],['../task.json'],[path+'/extra.json'],
        [path.replace(root+'/',root==='crm'?'board/':'crm/')],Array(2)]) {
      const r=reader({list:()=>paths,readText:()=>{reads++}})
      assert.deepEqual(await load(r),{state:'incomplete'})
    }
    assert.equal(reads,0)
  })
  test(root+' reject an unavailable history marker at either boundary',async()=>{
    for(const when of [1,2]) {
      let n=0
      const r=reader({history:async()=>++n===when?null:history()})
      assert.deepEqual(await load(r),{state:'unavailable'})
    }
    const r=reader({readText:p=>{r.id='bravo002';return files[p]}})
    assert.deepEqual(await load(r),{state:'unavailable'})
  })
  test(root+' retry lists and reads every task again after a commit',async()=>{
    for(const at of ['list',path,other]){
      let moved=false, calls=[]
      const mark=key=>{calls.push(key);if(key===at)moved=true}
      const r=reader({
        history:()=>moved?history('bbbbbbbbbbbb'):history(),
        list:folder=>{assert.equal(folder,root+'/tasks');mark('list');return [path,other]},
        readText:p=>{const value=moved?files[p].replace('r2','r3'):files[p];mark(p);return value}
      })
      assert.deepEqual(await load(r),{state:'changed'})
      const retry=await load(r)
      assert.equal(retry.state,'complete')
      assert.equal(retry.open,2)
      for(const key of [path,other]) assert.equal(JSON.parse(retry.snapshot.files[key]).x_evidence.revision,'r3')
      assert.deepEqual(calls,['list',path,other,'list',path,other])
      assert.throws(()=>{retry.snapshot.files[path]=''})
    }
  })
}
