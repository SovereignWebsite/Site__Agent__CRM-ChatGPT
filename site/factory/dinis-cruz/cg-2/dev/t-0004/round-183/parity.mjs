// Compare only the four inputs supported by the fixture-only UI.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const load=(folder,file)=>import(pathToFileURL(resolve(folder,'round-183',file)))
const [full,practice]=process.argv.slice(2)
const {plan}=await load(full,'plan.mjs')
const {plan:fixed}=await load(practice,'plan.mjs')
const {example}=await load(full,'example.mjs')
const {example:sample}=await load(practice,'example.mjs')
for(const root of ['crm','board']) for(const stage of ['waiting','done']){
  const request=example(root,stage)
  assert.deepEqual(sample(root,stage),request)
  const prepared=await plan(request)
  assert.equal(prepared.state,'Prepared on copy')
  assert.deepEqual(fixed(request),prepared)
  request.proposal.reason+='!'
  assert.deepEqual(fixed(request),{state:'Unknown example'})
}
console.log('PASS all four fixed previews match adapter, changed inputs declined')
