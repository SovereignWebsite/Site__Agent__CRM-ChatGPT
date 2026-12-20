// Local transport only. No network, no existing vault, no generated keys in logs.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {compareFolders} from './folders.mjs'

test('SGit committed listings across same-count task changes',async t=>{
  const exe=process.env.SGIT?resolve(process.env.SGIT):'sgit'
  const root=mkdtempSync(resolve('.inventory-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const copy=join(root,'writer'),store=join(root,'store')
  mkdirSync(store)
  function cli(cwd,...args){
    const r=spawnSync(exe,args,{cwd,input:'',encoding:'utf8',timeout:30000,
      env:{HOME:root,TMPDIR:root,PATH:process.env.PATH,LANG:'C.UTF-8',NO_COLOR:'1'}})
    if(r.status!==0)throw Error('Local SGit operation failed')
    return r.stdout
  }
  assert.ok(/v0\.27\.0\b/.test(cli(root,'--version')))
  cli(root,'init','--transport','local','--base-url',store,'writer')
  function put(dir,id,title){
    const record={schema:'crm.task/1',id,title,owner:'Dev',stage:'working',updated_at:'2026-12-16T09:05:00Z',history:[]}
    writeFileSync(join(copy,dir,'tasks',id+'.json'),JSON.stringify(record)+'\n')
  }
  for(const dir of ['crm','board']){
    mkdirSync(join(copy,dir,'tasks'),{recursive:true})
    put(dir,dir==='crm'?'t-0042':'t-0043','Initial')
  }
  function snapshot(message){
    cli(copy,'commit','-m',message)
    return new Map(['','crm/tasks/','board/tasks/'].map(prefix=>{
      const raw=cli(copy,'ls','--json',...prefix?[prefix]:[])
      try{return [prefix,JSON.parse(raw)]}catch{throw Error('Invalid SGit listing')}
    }))
  }
  const first=snapshot('Two synthetic tasks')
  put('crm','t-0042','Edited without a timestamp change')
  rmSync(join(copy,'board/tasks/t-0043.json'))
  put('board','org-task0001','Replacement')
  const second=snapshot('Edit one and replace another')
  for(const [a,b] of [[first,first],[second,second],[first,second],[second,first]]){
    // Deliberate skew between captured calls, never a claim about SGit consistency.
    const r=await compareFolders(prefix=>(prefix?b:a).get(prefix))
    assert.equal(r.calls,3)
    assert.equal(r.status,a===b?'same paths':'different')
    assert.deepEqual(r.crm,{shared:1,compared:1,changed:Number(a!==b),rootOnly:0,folderOnly:0})
    assert.deepEqual(r.board,{shared:Number(a===b),compared:Number(a===b),changed:0,
      rootOnly:Number(a!==b),folderOnly:Number(a!==b)})
  }
})
