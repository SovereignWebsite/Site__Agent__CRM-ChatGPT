// Two existing tasks, one per folder. New tasks default to the sibling's folder.
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {checkDownload} from './check-download.mjs'

export function splitFixture(root) {
  assert.ok(root==='board' || root==='crm')
  const alternate=root==='board'?'crm':'board'
  const target=copy(root), sibling=copy(alternate)
  const {path,request}=target
  const {other}=sibling
  const manifest={schema:'crm.vault/1',synthetic:true,name:'Split task practice'}
  if (alternate==='board') manifest.layout=crm.BOARD_LAYOUT
  const files={'manifest.json':JSON.stringify(manifest),[path]:target.files[path],[other]:sibling.files[other]}
  return {path,other,request,files,list:[path,other]}
}

export function verifyPaths(snapshot,seed) {
  const v=crm.readVault(snapshot.files,{vault_id:snapshot.id})
  assert.equal(crm.taskBoard(v,0).length,2)
  assert.equal(crm.taskPath(v,'t-0042'),seed.path)
  assert.equal(crm.taskPath(v,'t-0043'),seed.other)
  assert.equal(crm.taskPath(v,'t-0099'),seed.other.replace('t-0043','t-0099'))
  assert.deepEqual([...snapshot.list].sort(),[...seed.list].sort())
  assert.equal(snapshot.files['manifest.json'],seed.files['manifest.json'])
}

export function verifyProposal(json,snapshot,seed,title) {
  const draft=JSON.parse(json)
  assert.equal(checkDownload(crm,snapshot.id,snapshot,json),'same base')
  assert.equal(draft.path,seed.path)
  assert.equal(draft.ref,'crm:'+snapshot.id+'/task/t-0042')
  assert.equal(draft.baseText,snapshot.files[seed.path])
  const before=JSON.parse(draft.baseText)
  const after=JSON.parse(draft.text)
  assert.equal(after.title,title)
  for (const key of ['id','owner','stage','next_step','x_evidence','x_flags'])
    assert.deepEqual(after[key],before[key])
  assert.deepEqual(after.history.slice(0,-1),before.history)
  assert.deepEqual(after.history.at(-1).fields,['title'])
}
