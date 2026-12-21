import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {proposeTask} from './dev/crm/llm/tools.mjs'
import {reviewCopy} from './review-copy.mjs'

const at='2026-12-16T10:00:00Z'
const row=(path,record)=>({path,body:JSON.stringify(record),revision:'r1'})
const source={scope:'example/branch',load:'opened',complete:true,entries:[
  row('manifest.json',{schema:'crm.vault/1',layout:'board/1',synthetic:true}),
  row('crm/tasks/t-0042.json',{schema:'crm.task/1',id:'t-0042',owner:'Dev',stage:'working',
    title:'One task',updated_at:at,extension:{approved:false}})
]}
const view=crm.readVault(Object.fromEntries(source.entries.map(e=>[e.path,e.body])))
const {proposal:p}=proposeTask(view,{title:'Second task',owner:'Dev'},{crm,now:Date.parse(at)})
const copy=p.path+'\n'+JSON.stringify(p.after)
const original=JSON.stringify(source)
function check(title,expected,change=()=>{},draft=copy){
  test(title,()=>{
    const fresh=structuredClone(source)
    fresh.load='separate'
    change(fresh)
    const before=JSON.stringify(fresh)
    assert.equal(reviewCopy(crm,draft,source,fresh),expected)
    assert.equal(JSON.stringify(fresh),before)
    assert.equal(JSON.stringify(source),original)
  })
}
const same='same inputs · ID unreserved'
check('same bytes',same)
check('order only',same,s=>s.entries.reverse())
check('scope differs','scope unavailable',s=>s.scope='other/branch')
check('same load','independent load required',s=>s.load=source.load)
check('missing load','independent load required',s=>delete s.load)
check('layout changed','layout changed',s=>s.entries[0]=row('manifest.json',{schema:'crm.vault/1'}))
check('task disappeared','inputs changed',s=>s.entries.pop())
check('same time, extension changed','inputs changed',s=>s.entries[1].body=s.entries[1].body.replace('false','true'))
check('task moved','inputs changed',s=>s.entries[1].path='board/tasks/t-0042.json')
for(const folder of ['board','crm']){
  const path=folder+'/tasks/'+p.after.id+'.json'
  check(folder+' active','occupied ID',s=>s.entries.push(row(path,p.after)))
  check(folder+' deleted','restorable ID',s=>s.entries.push(row(path,{...p.after,deleted:{at,by:'Dev'}})))
}
for(const i of [0,1]){
  check('revision changed '+i,'revision changed or lost',s=>s.entries[i].revision='r2')
  check('revision lost '+i,'revision changed or lost',s=>delete s.entries[i].revision)
  check('partial read '+i,'unverified',s=>s.entries[i].body=null)
}
check('missing manifest','unverified',s=>s.entries.shift())
check('not complete','unverified',s=>s.complete=false)
check('not JSON','unverified',s=>s.entries[1].body='{')
check('wrong ID','unverified',s=>s.entries[1].path=p.path)
check('duplicate path','unverified',s=>s.entries.push(s.entries[1]))
check('duplicate ID across folders','unverified',s=>s.entries.push({...s.entries[1],path:'board/tasks/t-0042.json'}))
check('no deletion evidence','unverified',s=>s.entries.push(row(p.path,{...p.after,deleted:true})))
check('malformed draft','invalid draft',undefined,p.path+'\n{')
check('wrong draft path','invalid draft',undefined,copy.replace('board/','crm/'))
check('bad draft ID','invalid draft',undefined,copy.replace('0001','0002'))
check('wrong schema','invalid draft',undefined,copy.replace('crm.task/1','unrelated'))
test('no revision evidence remains explicit',()=>{
  const base=structuredClone(source)
  for(const item of base.entries)delete item.revision
  assert.equal(reviewCopy(crm,copy,base,{...base,load:'another'}),'same text only · ID unreserved')
})
test('successful empty task inventory',()=>{
  const base={...source,entries:source.entries.slice(0,1)}
  assert.equal(reviewCopy(crm,copy,base,{...base,load:'another'}),same)
})
