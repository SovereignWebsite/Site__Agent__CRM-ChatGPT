import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as crm from './compat/crm/model/crm.mjs'
import {unsecret} from './compat/crm/llm/llm.mjs'
import {makeTaskTools} from './compat/crm/llm/tools.mjs'
test('synthetic markers are refused before card creation',async()=>{
  const v=crm.readVault({'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true})})
  const [tool]=makeTaskTools({v,crm,owner:'Dev',hide:unsecret})
  for(const letter of ['A','B']){
    const sample='github_'+'pat_'+letter.repeat(32)
    assert.equal(unsecret(sample),'[hidden]')
    const answer=await tool.run({title:'Choose dates',next_step:'Review '+sample})
    assert.ok(typeof answer==='string'&&answer.startsWith('Not proposed'))
    assert.ok(!answer.includes(sample))
  }
  const allowed=await tool.run({title:'Choose dates',next_step:'Review [hidden]'})
  assert.equal(allowed.proposal.after.id,'org-task0001')
  assert.equal(v.tasks.length,0)
})
