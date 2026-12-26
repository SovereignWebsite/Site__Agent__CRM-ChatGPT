// All local operations stay inside a fresh synthetic vault with its own home.
// Return only fixture snapshots in memory. Never take a vault path or a draft.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,unlinkSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import * as crm from './dev/crm/model/crm.mjs'
import {committedBoard,localHead} from './committed-tasks.mjs'
import {splitFixture} from './split-fixture.mjs'

export async function moveCases(root,local=false) {
  const seed=splitFixture(root)
  const {path,other}=seed
  const destination=other.replace('t-0043','t-0042')
  const files={...seed.files}
  const dir=local?mkdtempSync(resolve('synthetic-move-')):null
  const vault=local?join(dir,'data'):null
  function run(cmd,...args) {
    if (!local) throw Error('Offline case')
    const result=spawnSync(process.env.SGIT?resolve(process.env.SGIT):'sgit',[cmd,...args],{
      cwd:cmd==='init'?dir:vault,encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe'],
      env:{HOME:dir,PATH:process.env.PATH,TMPDIR:dir}})
    if (result.status!==0) throw Error('Local SGit fixture failed: '+cmd)
    return result.stdout
  }
  try {
    let id='alpha001'
    if (local) {
      id=run('init','--base-url','http://127.0.0.1:1','data').match(/Vault ID: ([a-z0-9]{8})\b/)?.[1]
      assert.ok(id)
      for(const folder of ['crm/tasks','board/tasks']) mkdirSync(join(vault,folder),{recursive:true})
      for(const [p,text] of Object.entries(files)) writeFileSync(join(vault,p),text,{flag:'wx'})
    }
    const seen=new Set()
    let revision=0
    const reader={
      id,
      history(){
        if(local) return JSON.parse(run('history','log','-n','1','--json'))
        const key='obj-cas-imm-'+String(revision).padStart(12,'0')
        return {schema:'history_log_v1',commit_count:1,to_commit:key,commits:[{commit_id:key}]}
      },
      list(prefix){
        assert.equal(prefix,'')
        return local?JSON.parse(run('ls','--json')).map(e=>e.path):Object.keys(files)
      },
      readText(p){return local?run('cat',p):files[p]}
    }
    async function capture(message,expected) {
      revision++
      if(local) run('commit','-m',message)
      const head=localHead(reader.history())
      assert.ok(!seen.has(head))
      seen.add(head)
      const result=await committedBoard(crm,reader)
      if(!expected) {
        assert.deepEqual(result,{state:'incomplete'})
        // Supply raw duplicate inputs only to test the viewer's own refusal.
        const list=reader.list('')
        const raw=Object.fromEntries(list.map(p=>[p,reader.readText(p)]))
        assert.deepEqual(raw,files)
        return {id,files:raw,list:list.filter(p=>p!=='manifest.json')}
      }
      assert.equal(result.state,'complete')
      assert.equal(result.open,2)
      const s=result.snapshot
      assert.deepEqual({...s.files},files)
      const v=crm.readVault(s.files,{vault_id:id})
      assert.equal(crm.taskPath(v,'t-0042'),expected)
      assert.equal(crm.taskPath(v,'t-0043'),other)
      return s
    }
    const start=await capture('Split r2 tasks',path)
    files[destination]=files[path]
    if(local) writeFileSync(join(vault,destination),files[path],{flag:'wx'})
    const duplicate=await capture('Duplicate the synthetic target',null)
    delete files[path]
    if(local) unlinkSync(join(vault,path))
    const moved=await capture('Retain only the destination copy',destination)
    assert.equal(moved.files[destination],start.files[path])
    files[destination]=files[destination].replace('"revision": "r2"','"revision": "r3"')
    assert.notEqual(files[destination],moved.files[destination])
    if(local) writeFileSync(join(vault,destination),files[destination])
    const revised=await capture('Change only the evidence',destination)
    return {start,duplicate,moved,revised,path,destination,other}
  } finally {
    if(local) rmSync(dir,{recursive:true,force:true})
  }
}
