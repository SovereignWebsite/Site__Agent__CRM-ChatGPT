import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {committedBoard,committedTasks} from './committed-tasks.mjs'
import {copy} from './copies.mjs'
import {captureTask,previewCaptured} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'

const manifest = JSON.stringify({schema:'crm.vault/1',layout:'board/1'})
const marker = {'manifest.json':manifest}
function host(files) {
  const calls = []
  return {
    id:'alpha001', files, calls, revision:'aaaaaaaaaaaa',
    async history(){
      const id = 'obj-cas-imm-'+this.revision
      return {schema:'history_log_v1',to_commit:id,commit_count:1,commits:[{commit_id:id}]}
    },
    async list(prefix){
      calls.push(['list',prefix])
      return Object.keys(this.files).filter(p=>!prefix||p.startsWith(prefix+'/'))
    },
    async readText(path){
      calls.push(['read',path])
      return this.files[path]
    }
  }
}
const read = reader=>committedBoard(crm,reader)

for (const root of ['crm','board']) {
  const seed=copy(root)
  const {path,other,files}=seed
  const alternate=root==='crm'?'board':'crm'
  test(root+' an empty alternate prefix cannot establish a board count',async()=>{
    const r=host({...marker,...files,'mail/unused.eml':'ignored'})
    assert.equal((await committedTasks(crm,r,alternate)).state,'empty')
    const result=await read(r)
    assert.equal(result.open,2)
    assert.deepEqual(result.snapshot.list,[path,other])
    assert.ok(!r.calls.some(([,key])=>key==='mail/unused.eml'))
    assert.equal(crm.taskPath(crm.readVault(result.snapshot.files),'t-0042'),path)
  })
  test(root+' empty inventory becomes populated before the last history read',async()=>{
    const r=host(marker)
    const empty=await read(r)
    assert.equal(empty.state,'empty')
    assert.equal(empty.open,0)
    const list=r.list.bind(r)
    r.list=async prefix=>{
      const old=await list(prefix)
      r.files={...marker,...files}
      r.revision='bbbbbbbbbbbb'
      return old
    }
    assert.deepEqual(await read(r),{state:'changed'})
    r.calls.length=0
    const retry=await read(r)
    assert.equal(retry.open,2)
    assert.deepEqual(r.calls,[['list',''],['read','manifest.json'],['read',path],['read',other]])
  })
  test(root+' a missing, unreadable or malformed sibling blocks comparison',async()=>{
    for (const value of [null,undefined,'{','{}']) {
      const r=host({...marker,...files,[other]:value})
      assert.deepEqual(await read(r),{state:'incomplete'})
    }
    const r=host({...marker,...files})
    r.readText=async p=>{if(p===other)throw Error();return r.files[p]}
    assert.deepEqual(await read(r),{state:'unavailable'})
  })
  test(root+' a second file with the same identity in the other folder is ambiguous',async()=>{
    const second=copy(alternate)
    assert.deepEqual(await read(host({...marker,...files,[second.path]:files[path]})),{state:'incomplete'})
  })
  test(root+' a split board retains the stored path and checks fresh evidence',async()=>{
    const sibling=copy(alternate).other
    const r=host({...marker,[path]:files[path],[sibling]:files[other]})
    const first=await read(r)
    assert.equal(first.open,2)
    const base=captureTask(crm,r.id,first.snapshot,path)
    const draft=previewCaptured(crm,r.id,first.snapshot,base,seed.request)
    assert.equal(draft.path,path)
    const json=JSON.stringify({...draft,baseText:base.baseText},null,2)+'\n'
    assert.equal(checkDownload(crm,r.id,first.snapshot,json),'same base')
    r.files[path]=files[path].replace('r2','r3')
    r.revision='bbbbbbbbbbbb'
    assert.equal(checkDownload(crm,r.id,(await read(r)).snapshot,json),'source changed')
  })
}
test('a missing or unrecognised fixture manifest cannot turn into an empty board',async()=>{
  for (const files of [{},{'manifest.json':'{}'},{'manifest.json':'{'},{'manifest.json':null},
    {'manifest.json':'{"schema":"crm.personal/1"}'}])
    assert.deepEqual(await read(host(files)),{state:'unavailable'})
})
test('reject invalid, repeated and unsupported task paths before reading bodies',async()=>{
  for(const paths of [[null],['manifest.json'],['crm/tasks/../a.json'],['board/tasks/nested/a.json'],
    ['crm/tasks/file.txt'],['board/tasks'],['/board/tasks/a.json']]) {
    const r=host(marker)
    r.list=()=>['manifest.json',...paths]
    assert.deepEqual(await read(r),{state:'incomplete'})
    assert.deepEqual(r.calls,[])
  }
})
