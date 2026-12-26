// Standalone local experiment. Never accept a vault, path or draft from outside.
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {captureTask,previewCaptured,taskCoverage} from './title-preview.mjs'
import {checkDownload} from './check-download.mjs'
import {committedTasks} from './committed-tasks.mjs'

const cli = process.env.SGIT ? resolve(process.env.SGIT) : 'sgit'
async function exercise(root,dir) {
  const vault = join(dir,'data')
  function run(cmd,...args) {
    const r = spawnSync(cli,[cmd,...args],{cwd:cmd==='init'?dir:vault,encoding:'utf8',
      env:{HOME:dir,PATH:process.env.PATH,TMPDIR:dir},timeout:30000,stdio:['ignore','pipe','pipe']})
    if (r.status !== 0) throw Error('Local fixture command failed: '+cmd)
    return r.stdout
  }
  const id = run('init','--base-url','http://127.0.0.1:1','data').match(/Vault ID: ([a-z0-9]{8})\b/)?.[1]
  assert.ok(id)
  const seed = copy(root)
  const {path,other,list,files} = seed
  const capture = captureTask(crm,id,seed,path)
  const drafts = ['Confirm Monday','Confirm Friday'].map(title=>{
    const draft = previewCaptured(crm,id,seed,capture,{...seed.request,title})
    return JSON.stringify({...draft,baseText:capture.baseText},null,2)+'\n'
  })
  const outcomes = snapshot => drafts.map(json=>checkDownload(crm,id,snapshot,json))
  mkdirSync(join(vault,root,'tasks'),{recursive:true})
  for (const key of list) writeFileSync(join(vault,key),files[key],{flag:'wx'})
  run('commit','-m','Two r2 tasks',path,other)
  const updated = Object.fromEntries(list.map(key=>[key,files[key].replace('"revision": "r2"','"revision": "r3"')]))
  for (const key of list) assert.notEqual(updated[key],files[key])
  const reader = {
    id,
    history:()=>JSON.parse(run('history','log','-n','1','--json')),
    list:folder=>JSON.parse(run('ls','--json',folder)).map(e=>e.path).sort(),
    readText:key=>run('cat',key)
  }
  const initial = await committedTasks(crm,reader,root)
  assert.equal(initial.state,'complete')
  assert.deepEqual(outcomes(initial.snapshot),['same base','same base'])
  // Capture the exact same two reads as an unguarded control. Commit both
  // updates together after reading the first task and before reading the second.
  const observed = {}
  const interrupted = await committedTasks(crm,{...reader,readText(key) {
    observed[key] = reader.readText(key)
    if (key === path) {
      for (const name of list) writeFileSync(join(vault,name),updated[name])
      run('commit','-m','Revise both evidence records',path,other)
    }
    return observed[key]
  }},root)
  assert.deepEqual(interrupted,{state:'changed'})
  assert.equal(observed[path],files[path])
  assert.equal(observed[other],updated[other])
  const mixed = {id,list:initial.snapshot.list,files:observed}
  assert.equal(taskCoverage(crm,mixed).state,'complete')
  assert.deepEqual(outcomes(mixed),['same base','same base'])
  const retry = await committedTasks(crm,reader,root)
  assert.equal(retry.state,'complete')
  assert.deepEqual({...retry.snapshot.files},updated)
  assert.deepEqual(outcomes(retry.snapshot),['source changed','source changed'])
  console.log(root+' | mixed r2/r3 passed coverage and matched both bases | withheld | retry r3/r3 both stale')
}
for (const root of ['crm','board']) {
  const dir = mkdtempSync(resolve('synthetic-'))
  try { await exercise(root,dir) } finally { rmSync(dir,{recursive:true,force:true}) }
}
