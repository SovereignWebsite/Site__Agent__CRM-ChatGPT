import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {committedBoard} from './committed-tasks.mjs'
import {splitFixture,verifyPaths,verifyProposal} from './split-fixture.mjs'
import {captureTask,previewCaptured} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'

const id='alpha001'
function session(seed) {
  return {
    id,files:{...seed.files},revision:'aaaaaaaaaaaa',
    history(){
      const key='obj-cas-imm-'+this.revision
      return {schema:'history_log_v1',commit_count:1,to_commit:key,commits:[{commit_id:key}]}
    },
    list(prefix){assert.equal(prefix,'');return Object.keys(this.files)},
    readText(key){return this.files[key]}
  }
}
const load = r=>committedBoard(crm,r)
function draft(s,seed,title) {
  const base=captureTask(crm,id,s,seed.path)
  const change=previewCaptured(crm,id,s,base,{...seed.request,title})
  const json=JSON.stringify({...change,baseText:base.baseText},null,2)+'\n'
  verifyProposal(json,s,seed,title)
  return json
}
for(const root of ['crm','board']) {
  const seed=splitFixture(root)
  const {path,other}=seed
  const destination=other.replace('t-0043','t-0042')
  for(const mode of ['target','sibling','empty']) {
    test(root+' split board retry after '+mode,async()=>{
      const r=session(seed)
      const initial=(await load(r)).snapshot
      verifyPaths(initial,seed)
      const downloads=['Confirm Monday','Confirm Friday'].map(title=>draft(initial,seed,title))
      const order=mode==='sibling'?[other,path]:[path,other]
      const manifest='manifest.json'
      if(mode==='empty') {
        r.files={[manifest]:seed.files[manifest]}
        assert.equal((await load(r)).state,'empty')
      }
      let moved=false
      const refresh=()=>{
        r.revision='bbbbbbbbbbbb'
        for (const p of order) r.files[p]=seed.files[p].replace('r2','r3')
        moved=true
      }
      const calls=[]
      r.list=prefix=>{
        assert.equal(prefix,'')
        calls.push('list')
        if(mode==='empty'&&!moved){refresh();return [manifest]}
        return [manifest,...order]
      }
      r.readText=p=>{
        calls.push(p)
        const result=r.files[p]
        if(!moved&&p===order[0])refresh()
        return result
      }
      assert.deepEqual(await load(r),{state:'changed'})
      calls.length=0
      const retry=await load(r)
      assert.deepEqual(calls,['list',manifest,...order])
      assert.equal(retry.open,2)
      verifyPaths(retry.snapshot,seed)
      for(const json of downloads){
        assert.equal(JSON.parse(json).path,path)
        assert.equal(checkDownload(crm,id,retry.snapshot,json),'source changed')
      }
      const fresh=draft(retry.snapshot,seed,'Confirm Wednesday')
      assert.equal(JSON.parse(JSON.parse(fresh).baseText).x_evidence.revision,'r3')
      assert.equal(checkDownload(crm,id,initial,fresh),'source changed')
    })
  }
  test(root+' changing only the default does not redirect a stored proposal',async()=>{
    const r=session(seed)
    const json=draft((await load(r)).snapshot,seed,'Confirm Monday')
    r.files['manifest.json']=splitFixture(root==='crm'?'board':'crm').files['manifest.json']
    r.revision='cccccccccccc'
    const {snapshot}=await load(r)
    assert.equal(checkDownload(crm,id,snapshot,json),'same base')
    assert.equal(crm.taskPath(crm.readVault(snapshot.files),'t-0042'),path)
  })
  test(root+' duplicate and moved identities never silently redirect a download',async()=>{
    const r=session(seed)
    const json=draft((await load(r)).snapshot,seed,'Confirm Friday')
    r.files[destination]=r.files[path]
    r.revision='cccccccccccc'
    assert.deepEqual(await load(r),{state:'incomplete'})
    delete r.files[path]
    r.revision='dddddddddddd'
    const {snapshot}=await load(r)
    assert.equal(crm.taskPath(crm.readVault(snapshot.files),'t-0042'),destination)
    assert.throws(()=>checkDownload(crm,id,snapshot,json),/original path/)
  })
}
