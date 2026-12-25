// Synthetic round trip only. This runner accepts no existing vault or draft.
import assert from 'node:assert/strict'
import {mkdtempSync, mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {readbackState} from './readback-state.mjs'
const {chromium}=createRequire(import.meta.url)('playwright')
const cli=process.env.SGIT ? resolve(process.env.SGIT) : 'sgit'
const flags=process.env.CHROMIUM ? {executablePath:process.env.CHROMIUM} : {}
const text=p=>readFileSync(p,'utf8')
const titles=['Confirm Monday','Confirm Friday']

async function run(root,dir){
  const vault=join(dir,'data')
  const seed=copy(root)
  const {path,other}=seed
  const folder=root+'/tasks'
  function sgit(cmd,...args){
    // Never print init output or inherit session access. Only local operations.
    const r=spawnSync(cli,[cmd,...args],{cwd:cmd==='init'?dir:vault,
      env:{HOME:dir,PATH:process.env.PATH,TMPDIR:dir},encoding:'utf8',
      stdio:['ignore','pipe','pipe'],timeout:30000})
    if(r.status!==0) throw Error('Local sgit '+cmd+' failed')
    return r.stdout
  }
  const id=sgit('init','--base-url','http://127.0.0.1:1','data').match(/Vault ID: ([a-z0-9]{8})\b/)?.[1]
  assert.ok(id,'No local fixture ID')
  mkdirSync(join(vault,folder),{recursive:true})
  for(const key of seed.list) writeFileSync(join(vault,key),seed.files[key],{flag:'wx'})
  sgit('commit','-m','Synthetic r2',path,other)

  function snapshot(head){
    const list=head ? JSON.parse(sgit('ls','--json',folder)).map(e=>e.path)
      : readdirSync(join(vault,folder)).map(name=>folder+'/'+name)
    assert.deepEqual(list.sort(),[path,other])
    const files=Object.fromEntries(list.map(p=>[p,head?sgit('cat',p):text(join(vault,p))]))
    assert.equal(files[other],seed.files[other])
    return {id,list,files}
  }
  const initial=snapshot(true)
  assert.deepEqual(initial.files,seed.files)
  const drafts=[]
  const errors=[]
  // Use a new page and browser context for each committed snapshot. Substitute
  // only the generated source ID and two local task texts in the mock host.
  async function view(source,states){
    const template=text(root==='crm'?'practice.html':'board.html')
    const marker="vaultId:'alpha001'"
    const data=/^  const \{files,path,other\}=.*$/gm
    assert.equal(template.split(marker).length,2)
    assert.equal(template.match(data).length,1)
    const fixture=JSON.stringify({files:source.files,path,other}).replaceAll('<','\\u003c')
    const html=template.replace(marker,"vaultId:'"+source.id+"'")
      .replace(data,()=> '  const {files,path,other}='+fixture)
    const file=join(dir,'viewer.html')
    writeFileSync(file,html)
    const url=pathToFileURL(file).href
    const browser=await chromium.launch(flags)
    try{
      const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true})
      page.setDefaultTimeout(5000)
      page.on('pageerror',()=>errors.push('page error'))
      await page.route('**/*',r=>{
        if(r.request().url()===url) return r.continue()
        errors.push('unexpected request')
        return r.abort()
      })
      await page.goto(url)
      await page.locator('details[data-path="'+path+'"] summary').press('Enter')
      const field=page.getByLabel('Proposed title')
      await field.waitFor()
      assert.equal(await page.evaluate(p=>RAWTEXT[p],path),source.files[path])
      if(!states){
        for(const title of titles){
          await field.fill(title)
          await page.getByRole('button',{name:'Preview title'}).press('Enter')
          const [f]=await Promise.all([page.waitForEvent('download'),
            page.getByRole('button',{name:'Download draft JSON'}).press('Enter')])
          const json=text(await f.path())
          const draft=JSON.parse(json)
          assert.equal(draft.ref,'crm:'+id+'/task/t-0042')
          assert.equal(draft.path,path)
          assert.equal(draft.baseText,seed.files[path])
          assert.equal(JSON.parse(draft.text).title,title)
          const ref=f.suggestedFilename().split('.')[1]
          assert.match(ref,/^[a-f0-9]{4}(-[a-f0-9]{4}){3}$/)
          drafts.push({json,ref})
        }
        assert.notEqual(drafts[0].ref,drafts[1].ref)
      } else {
        for(const [i,{json,ref}] of drafts.entries()){
          await page.getByLabel('Check a downloaded draft').setInputFiles({
            name:'renamed.json',mimeType:'application/json',buffer:Buffer.from(json)})
          await page.waitForFunction(r=>document.querySelector('#comparison-result').textContent.includes(r),ref)
          const msg=await page.locator('#comparison-result').innerText()
          assert.ok(msg.startsWith(states[i]))
        }
        assert.equal(await field.inputValue(),'')
      }
      assert.deepEqual(errors,[])
    } finally {await browser.close()}
  }
  await view(initial)
  const monday=JSON.parse(drafts[0].json).text
  const inspect=(work,head,i=0)=>readbackState(crm,work,head,drafts[i].json)
  function report(step,head,expected){
    const work=snapshot(false)
    const result=drafts.map((_,i)=>inspect(work,head,i))
    assert.deepEqual(result.map(r=>r.state),expected)
    console.log(JSON.stringify({root,step,results:result}))
    return result
  }
  report('initial',initial,['same base','same base'])
  const incomplete=structuredClone(initial)
  delete incomplete.files[other]
  assert.equal(inspect(incomplete,initial).state,'unavailable')
  assert.equal(inspect(initial,incomplete).state,'unavailable')
  assert.equal(inspect(initial,{...initial,id:'other002'}).state,'unavailable')

  // Controlled fixture writes only, never to a path taken from a draft.
  assert.equal(inspect(snapshot(false),snapshot(true)).state,'same base')
  writeFileSync(join(vault,path),monday)
  const old=snapshot(true)
  const dirty=report('before commit',old,['copies differ','copies differ'])
  assert.deepEqual(dirty[0],{state:'copies differ',local:'same text',head:'same base'})
  assert.equal(old.files[path],seed.files[path])
  await view(old,['The original task matches','The original task matches'])
  assert.equal(text(join(vault,path)),monday)
  sgit('commit','-m','Apply one synthetic title',path)
  const committed=snapshot(true)
  assert.equal(committed.files[path],monday)
  report('after commit',committed,['same text','source changed'])
  const board=crm.taskBoard(crm.readVault(committed.files,{vault_id:id}),0)
  const task=board.find(t=>t.id==='t-0042')
  const original=JSON.parse(seed.files[path])
  assert.equal(board.length,2)
  assert.equal(task.title,titles[0])
  for(const k of ['owner','next_step','stage','x_evidence','x_flags']) assert.deepEqual(task[k],original[k])
  assert.deepEqual(task.history.slice(0,-1),original.history)
  assert.deepEqual(task.history.at(-1).fields,['title'])
  await view(committed,['This copy matches','The task changed'])
  assert.deepEqual(snapshot(true),committed)

  const revised=monday.replace('"revision": "r2"','"revision": "r3"')
  assert.notEqual(revised,monday)
  writeFileSync(join(vault,path),revised)
  const later=report('evidence pending',snapshot(true),['copies differ','copies differ'])
  assert.equal(later[1].local,'source changed')
  assert.equal(later[1].head,'source changed')
  sgit('commit','-m','Revise synthetic evidence only',path)
  const final=snapshot(true)
  assert.equal(final.files[path],revised)
  report('evidence committed',final,['source changed','source changed'])
  await view(final,['The task changed','The task changed'])
  assert.deepEqual(snapshot(true),final)
}
for(const root of ['crm','board']){
  const dir=mkdtempSync(resolve('synthetic-'))
  try {await run(root,dir)} finally {rmSync(dir,{recursive:true,force:true})}
}
