// Synthetic local transport only. Run in a writable disposable directory.
// SGit creates a new vault and key inside the sandbox for this test.
// No existing vault inputs, remote URLs, pushes or branch changes.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {readVault,taskBoard,checkTask} from './dev/crm/model/crm.mjs'
import {applyReviewed} from './reviewed.mjs'
import {readBack} from './readback.mjs'

const exe=process.env.SGIT?resolve(process.env.SGIT):'sgit'
const owner='Dev',datasetId='fixture',base='2026-12-16T09:05:00Z',at='2026-12-19T12:00:00Z'
const json=r=>JSON.stringify(r)+'\n'

test('working files, local SGit commits and a fresh local-transport clone',async t=>{
  const root=mkdtempSync(resolve('.sgit-test-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const writer=join(root,'writer'),store=join(root,'store')
  mkdirSync(store)
  // Capture all output. Never include CLI output, generated credentials
  // or local path details in an assertion, diagnostic or saved report.
  function cli(cwd,args,input='',missing=false){
    const r=spawnSync(exe,args,{cwd,input,encoding:'utf8',timeout:30000,maxBuffer:12*1024*1024,
      env:{HOME:root,PATH:process.env.PATH,TMPDIR:root,LANG:'C.UTF-8',NO_COLOR:'1'}})
    if(missing && r.status===1 && /not found/i.test(r.stdout+r.stderr))return null
    if(r.status!==0)throw Error('Local SGit '+args[0]+' failed. Check installation and CLI version.')
    return r.stdout
  }
  assert.match(cli(root,['--version']),/v0\.27\.0\b/)
  const init=cli(root,['init','--transport','local','--base-url',store,'writer'])
  const key=init.match(/^\s*Vault key:\s*(\S+)/im)?.[1]
  if(!key)throw Error('No generated local key')
  const commit=message=>cli(writer,['commit','-m',message])
  // Reopen an immutable local branch snapshot without its working files.
  // This is deliberately distinct from cloning the default named branch.
  function copyBranch(label){
    const dir=join(root,label)
    mkdirSync(dir)
    cpSync(join(writer,'.sg_vault'),join(dir,'.sg_vault'),{recursive:true})
    return dir
  }
  function read(dir,path){
    const text=cli(dir,['cat',path],'',true)
    if(text===null)return null
    const meta=JSON.parse(cli(dir,['cat','--json',path]))
    assert.equal(meta.path,path)
    assert.equal(meta.size,Buffer.byteLength(text))
    assert.ok(meta.blob_id)
    return {text,record:JSON.parse(text),path,datasetId,recordRevision:meta.blob_id}
  }
  const tasks=['crm','board'].map((dir,i)=>{
    const id='t-004'+(i+3),path=dir+'/tasks/'+id+'.json'
    const record={schema:'crm.task/1',id,owner,title:'Schedule '+i,stage:'working',updated_at:base,
      next_step:'Compare slots',history:[],custom:{label:'Café 🎁',rank:0,flag:false,unused:null}}
    const proposal={schema:'crm.change-proposal/1',id,owner,base,stage:'working',requester:'Design',
      reason:'Changed dates',next_step:'Check the calendar',operation:'slot-'+i}
    mkdirSync(dirname(join(writer,path)),{recursive:true})
    writeFileSync(join(writer,path),json(record),{flag:'wx'})
    return {path,record,proposal}
  })
  const manifest={schema:'crm.vault/1',synthetic:true}
  writeFileSync(join(writer,'manifest.json'),json(manifest))
  commit('Synthetic baseline')
  const baseline=copyBranch('before')
  for(const item of tasks){
    const {path,proposal,record}=item
    const original=read(baseline,path)
    assert.deepEqual(original.record,record)
    const origin={datasetId,path,proposal,recordRevision:original.recordRevision}
    // Single writer only. This check and the file write are not atomic.
    const store={actor:owner,writable:true,latest:async()=>{
      const s=read(writer,path)
      return {...s,version:s.recordRevision}
    },compareAndSwap:async(id,version,candidate)=>{
      if(id!==record.id||version!==original.recordRevision||readFileSync(join(writer,path),'utf8')!==original.text)return false
      item.intent={datasetId,path,proposal,record:structuredClone(candidate)}
      writeFileSync(join(writer,path),json(candidate))
      return true
    }}
    item.save=()=>applyReviewed(store,origin,proposal,at)
    assert.equal(await item.save(),'pending verification')
    assert.equal(await readBack(item.intent,()=>read(writer,path)),'unverified')
  }
  commit('Apply both synthetic proposals')
  const saved=copyBranch('saved')
  const files={'manifest.json':json(manifest)}
  for(const item of tasks){
    const {path,intent}=item
    const s=read(saved,path)
    assert.equal(await readBack(intent,()=>s),'matches read-back')
    assert.equal(await item.save(),'already recorded')
    assert.deepEqual(s.record.custom,item.record.custom)
    assert.equal(s.record.history.length,1)
    assert.ok(!existsSync(join(saved,path)))
    files[path]=s.text
    item.committed=s
    writeFileSync(join(writer,path),json({...s.record,stage:'parked'}))
    assert.equal(await readBack(intent,()=>read(writer,path)),'matches read-back')
    assert.equal(JSON.parse(readFileSync(join(writer,path))).stage,'parked')
  }
  const v=readVault(files)
  assert.deepEqual(taskBoard(v,Date.parse(at)).map(r=>r.id).sort(),tasks.map(i=>i.record.id))
  for(const task of v.tasks)assert.deepEqual(checkTask(v,task),[])
  commit('Park both without changing their timestamps')
  const later=copyBranch('later')
  // The only clone source is this test's new local directory. Pass the
  // generated key on stdin and discard the command output.
  cli(root,['clone','--transport','local','--base-url',join(writer,'.sg_vault'),'-','reader'],key+'\n')
  const reader=join(root,'reader')
  for(const {path,intent,committed,save} of tasks){
    const current=read(later,path)
    assert.ok(current.recordRevision!==committed.recordRevision)
    assert.equal(current.record.updated_at,committed.record.updated_at)
    assert.equal(await readBack(intent,()=>current),'history only')
    assert.equal(await readBack(intent,()=>read(saved,path)),'matches read-back')
    assert.equal(await save(),'already recorded')
    assert.equal(read(writer,path).record.stage,'parked')
    assert.ok(!existsSync(join(reader,path)))
    const absent=read(reader,path)
    assert.equal(absent,null)
    assert.equal(await readBack(intent,()=>absent),'unverified')
    t.diagnostic(path+' · staged unverified, committed match, parked history only, default clone unverified')
  }
})
