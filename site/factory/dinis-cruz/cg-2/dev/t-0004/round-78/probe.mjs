// Observe the pinned model's native outputs on disposable fixtures. Never apply them.
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'

const edits={
  title:{title:'Review dates'},
  stage:{stage:'done'},
  scheduled_for:{scheduled_for:'2026-12-28'},
  next_step_due:{next_step_due:'2026-12-29'},
  links:{links:['https://example.org/review']}
}
for(const [kind,patch] of Object.entries(edits)){
  let omitted=0, total=0
  for(const root of ['crm','board']){
    const {files,list,request}=copy(root)
    for(const path of list){
      const t=JSON.parse(files[path])
      const [file]=crm.editTaskFiles(crm.readVault(files),t.id,patch,{by:t.owner,at:request.at})
      const out=JSON.parse(file.text)
      assert.equal(file.path,path)
      assert.equal(out.owner,t.owner)
      assert.deepEqual(out.history.slice(0,-1),t.history)
      assert.equal(out.history.length,t.history.length+1)
      if(!Object.hasOwn(out,'x_evidence'))omitted++
      else assert.deepEqual(out.x_evidence,t.x_evidence)
      total++
    }
  }
  console.log(kind,omitted,'of',total,'outputs omitted x_evidence')
}
