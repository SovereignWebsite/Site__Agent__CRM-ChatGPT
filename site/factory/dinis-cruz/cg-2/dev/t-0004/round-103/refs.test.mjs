// Run from the round102 replay directory after building the two copies.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'

for(const root of ['crm','board'])test(root+' missing local reference warns only in the named data vault',()=>{
  const x=copy(root)
  const ref='crm:alpha001/task/t-0099'
  const task={...JSON.parse(x.files[x.path]),refs:[ref]}
  x.files[x.path]=JSON.stringify(task)
  for(const vault_id of [null,'alpha001','bravo002']){
    const v=crm.readVault(x.files,{vault_id})
    const local=vault_id==='alpha001'
    assert.equal(crm.refExists(v,ref),local?false:null)
    assert.equal(crm.crmWarnings(v).filter(w=>w.includes(ref)).length,local?1:0)
    assert.deepEqual(crm.checkTask(v,task),[])
    assert.equal(crm.taskBoard(v,0).filter(t=>t.open).length,2)
  }
})
