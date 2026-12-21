// Synthetic local transport only. Run in a writable disposable directory.
// SGit creates a new vault and key inside the sandbox for this test.
// No existing vault inputs, remote URLs, pushes or branch changes.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {cpSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import * as crm from './dev/crm/model/crm.mjs'
import {proposeTask,nextTaskId} from './dev/crm/llm/tools.mjs'
import {reviewCopy} from './review-copy.mjs'
const exe=process.env.SGIT?resolve(process.env.SGIT):'sgit'
test('stale working copy, independent committed task files and Restore',t=>{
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
  // Exhaustive path set for this closed fixture only. "cat" reads the
  // branch commit. The writer never receives a path taken from Ask.
  const files={'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,layout:'board/1'})}
  const write=(path,text)=>{
    files[path]=text
    mkdirSync(dirname(join(writer,path)),{recursive:true})
    writeFileSync(join(writer,path),text)
  }
  const stamp={at:'2026-12-16T09:05:00Z',by:'Dev'}
  write('manifest.json',files['manifest.json'])
  for(const [i,folder] of ['crm','board'].entries()){
    const id='t-004'+(2+i)
    write(folder+'/tasks/'+id+'.json',JSON.stringify({schema:'crm.task/1',id,owner:'Dev',
      title:'Task '+i,stage:'working',updated_at:stamp.at}))
  }
  commit('Two synthetic tasks')
  const basePaths=Object.keys(files)
  function load(label,paths){
    const dir=copyBranch(label)
    const entries=paths.map(path=>{
      const body=cli(dir,['cat',path])
      const info=JSON.parse(cli(dir,['cat','--json',path]))
      if(info.path!==path||info.size!==Buffer.byteLength(body)||!info.blob_id)throw Error('Incomplete fixture')
      return {path,body,revision:info.blob_id}
    })
    return {load:label,scope:'synthetic-local-branch',complete:true,entries}
  }
  const opened=load('opened',basePaths)
  const view=s=>crm.readVault(Object.fromEntries(s.entries.map(e=>[e.path,e.body])))
  const {proposal}=proposeTask(view(opened),{title:'Check dates',owner:'Dev'},{crm,now:Date.parse(stamp.at)})
  const copy=proposal.path+'\n'+JSON.stringify(proposal.after)
  const review=s=>reviewCopy(crm,copy,opened,s)
  assert.equal(review(opened),'independent load required')
  const prior=load('before',basePaths)
  assert.equal(review(prior),'same inputs · ID unreserved')
  const id='org-task0001',path='board/tasks/org-task0001.json'
  assert.equal(proposal.path,path)
  const [file]=crm.taskFile(view(opened),{id,title:'Different work',owner:'Design',...stamp})
  write(file.path,file.text)
  commit('Another participant claims the suggested ID')
  const fresh=load('after',Object.keys(files))
  assert.equal(view(opened).tasks.length,2)
  assert.equal(view(fresh).tasks.length,3)
  // Even a previously independent check cannot establish a later state.
  assert.equal(review(prior),'same inputs · ID unreserved')
  assert.equal(review(fresh),'occupied ID')
  const [gone]=crm.deleteRecordFiles(view(fresh),'task',id,{at:'2026-12-16T10:00:00Z',by:'Design'})
  write(gone.path,gone.text)
  commit('Keep the claimed task for restore')
  const retained=load('retained',Object.keys(files))
  assert.equal(view(retained).tasks.length,2)
  assert.equal(review(retained),'restorable ID')
  assert.equal(nextTaskId(view(retained)),'org-task0002')
  assert.equal(view(retained).gone.task[0].title,'Different work')
})
