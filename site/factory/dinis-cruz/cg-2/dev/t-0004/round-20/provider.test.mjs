// Synthetic provider metadata only. No provider request leaves this process.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as base from './candidate/crm/llm/llm.mjs'
import * as current from './compat/crm/llm/llm.mjs'

for(const [version,llm] of [['base',base],['current',current]]){
  for(const passProvider of [false,true]){
    test(version+' with provider argument '+passProvider,async()=>{
      const host=llm.sgVault({llm:{available:async()=>({ok:true}),models:async()=>[]}})
      assert.equal(host.offDevice,true)
      const status=await host.available()
      const text=passProvider?llm.headLine(status,host):llm.headLine(status)
      const accurate=version==='current'&&passProvider
      assert.equal(text.includes('leave this device'),accurate)
      assert.equal(text.includes('built into this browser'),!accurate)
      if(accurate)assert.ok(text.includes(host.label))
    })
  }
}
test('a browser provider keeps the local headline',()=>{
  const text=current.headLine({ok:true},{offDevice:false})
  assert.match(text,/built into this browser/)
  assert.doesNotMatch(text,/leave this device/)
})
