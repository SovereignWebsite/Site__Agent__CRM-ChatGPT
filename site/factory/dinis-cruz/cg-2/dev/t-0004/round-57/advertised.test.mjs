// No live vault. Load only the pinned, synthetic SG/App fixture function.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {compareFolders} from './folders.mjs'

const script=readFileSync('branch/crm/tests/browser-vault-task-snapshot.cjs','utf8')
assert.equal(createHash('sha256').update(script).digest('hex'),'0afe721148502118744c47f0920a440effd915806d1da029721944e1b0db6ee2')
const fixture=script.slice(script.indexOf('function fixture()'),script.indexOf('async function review('))
for(const mode of ['plain','wrong','file','base','changed']){
  test('Design fixture '+mode,async()=>{
    const ctx={}
    ctx.window=ctx
    runInNewContext(fixture+'\nfixture()',ctx)
    ctx.mode=mode
    const result=await compareFolders(ctx.sg.vfs.list,{advertisedOnly:true})
    assert.deepEqual([...ctx.calls],['','crm/tasks/'])
    assert.ok(!JSON.stringify(result).includes('fixture-only'))
    if(mode==='wrong'||mode==='file')assert.deepEqual(result,{status:'unavailable',calls:2})
    else{
      assert.equal(result.status,'one folder checked')
      assert.equal(result.board,undefined)
      assert.deepEqual(result.crm,{rootOnly:0,folderOnly:0,shared:1,compared:Number(mode!=='plain'),changed:0})
    }
  })
}

for(const dir of ['crm','board'])for(const mode of [
  'empty','bare parent','relative','full','other folder','self file','denied','extra',
  'replaced','directory only','both','fallback','no directory','nested','strict'
])test(dir+' '+mode,async()=>{
  const prefix=dir+'/tasks/', other=(dir==='crm'?'board':'crm')+'/tasks/'
  const self={path:prefix,type:'folder'}, row={path:prefix+'example.json',type:'file'}
  const calls=[]
  const list=async path=>{
    calls.push(path)
    if(!path&&mode==='fallback')throw Error('internal-marker')
    if(!path||path==='/'){
      if(mode==='bare parent')return [{name:dir+'/'}]
      if(mode==='empty')return []
      if(mode==='directory only')return [self]
      if(mode==='no directory')return [row]
      if(mode==='both')return [self,row,{path:other,type:'folder'}]
      return [self,row]
    }
    if(path===other&&mode==='both')return [{path:other,type:'folder'}]
    if(path!==prefix||mode==='denied')throw Error('internal-marker')
    if(mode==='directory only')return [self]
    if(mode==='other folder')return [{path:other,type:'folder'},row]
    if(mode==='self file')return [{path:prefix.slice(0,-1),type:'file'},row]
    if(mode==='relative')return [self,{name:'example.json'}]
    if(mode==='extra')return [self,row,{name:'extra.json'}]
    if(mode==='replaced')return [self,{name:'extra.json'}]
    if(mode==='nested')return [self,row,{path:prefix+'child/notes.json'}]
    return [{path:'/'+prefix.slice(0,-1),type:'directory'},row]
  }
  const report=await compareFolders(list,{advertisedOnly:mode!=='strict'})
  assert.equal(report.calls,calls.length)
  assert.ok(!JSON.stringify(report).includes('internal-marker'))
  if(mode==='empty'||mode==='bare parent'){
    assert.deepEqual(report,{status:'not checked',calls:1})
    return
  }
  if(!['both','strict'].includes(mode))assert.ok(!calls.includes(other))
  if(['denied','self file','other folder','strict'].includes(mode)){
    assert.equal(report.status,'unavailable')
    return
  }
  if(['extra','replaced'].includes(mode)){
    assert.equal(report.status,'different')
    assert.equal(report[dir].folderOnly,1)
    assert.equal(report[dir].rootOnly,Number(mode==='replaced'))
    return
  }
  assert.equal(report[dir].shared,Number(mode!=='directory only'))
  assert.equal(report.status,mode==='both'?'same paths':'one folder checked')
})
