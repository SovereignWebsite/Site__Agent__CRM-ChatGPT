import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {makeTaskTools} from './dev/crm/llm/tools.mjs'
import {reviewBatch} from './review-batch.mjs'

const at='2026-12-16T10:00:00Z'
const row=(path,record)=>({path,body:JSON.stringify(record),revision:'r1'})
const source={scope:'example/branch',load:'opened',complete:true,entries:[
  row('manifest.json',{schema:'crm.vault/1',layout:'board/1',synthetic:true})
]}
const view=crm.readVault(Object.fromEntries(source.entries.map(e=>[e.path,e.body])))
const propose=async()=> (await makeTaskTools({v:view,crm,owner:'Dev',now:()=>Date.parse(at)})[0].run({title:'Sample task'})).proposal
const first=await propose(),second=await propose()
assert.notEqual(first.after.id,second.after.id)
const text=(p,fields={})=>p.path+'\n'+JSON.stringify({...p.after,...fields})
const a=text(first),b=text(first,{title:'Other draft'}),c=text(second)
const clear='no overlap · IDs unreserved',hold='review required',unknown='unverified'
const clash='competing drafts',repeat='repeated text',none='none',unsure='unknown'
const same='same inputs · ID unreserved'
function check(name,copies,state,overlaps,change=()=>{},expected=same){
  test(name,()=>{
    const base=structuredClone(source)
    const fresh={...structuredClone(source),load:'new'}
    change(fresh,base)
    const before=structuredClone({base,fresh,copies})
    const result=reviewBatch(crm,copies,base,fresh)
    assert.deepEqual({base,fresh,copies},before)
    assert.deepEqual(result,{state,items:overlaps.map((overlap,i)=>({
      snapshot:Array.isArray(expected)?expected[i]:expected,overlap
    }))})
  })
}
check('one draft',[a],clear,[none])
check('same title, different IDs',[a,c],clear,[none,none])
check('separate intent cannot be ruled out',[a,a],hold,[repeat,repeat])
check('same ID, different drafts',[a,b],hold,[clash,clash])
check('all contenders',[a,a,c,b],hold,[clash,clash,none,clash])
check('reverse order',[b,c,a,a],hold,[clash,none,clash,clash])
check('preserve false and null',[text(first,{extra:false}),text(first,{extra:null})],hold,[clash,clash])
check('byte differences require review',[a,a+' '],hold,[clash,clash])
check('occupied and competing',[a,b,c],hold,[clash,clash,none],
  s=>s.entries.push(row(first.path,first.after)),['occupied ID','occupied ID','inputs changed'])
check('deleted in other folder',[a,b],hold,[clash,clash],
  s=>s.entries.push(row(first.path.replace('board/','crm/'),{...first.after,deleted:{by:'Dev',at}})),'restorable ID')
check('lost marker',[a],hold,[none],s=>delete s.entries[0].revision,'revision changed or lost')
check('no markers',[a],clear,[none],(s,base)=>{
  delete base.entries[0].revision
  delete s.entries[0].revision
},'same text only · ID unreserved')
check('partial inventory',[a,b],unknown,[unsure,unsure],s=>s.complete=false,'unverified')
check('wrong branch',[a],unknown,[unsure],s=>s.scope='example/other','scope unavailable')
check('same load',[a],unknown,[unsure],s=>s.load=source.load,'independent load required')
check('malformed member',[a,'bad'],unknown,[unsure,unsure],undefined,[same,'invalid draft'])
check('missing member',[,a],unknown,[unsure,unsure],undefined,['invalid draft',same])
check('retain known conflicts',[a,null,b],unknown,[clash,unsure,clash],undefined,[same,'invalid draft',same])
check('wrong layout',[a,a.replace('board/','crm/')],unknown,[unsure,unsure],undefined,[same,'invalid draft'])
check('empty',[],unknown,[])
check('not a list',null,unknown,[])
