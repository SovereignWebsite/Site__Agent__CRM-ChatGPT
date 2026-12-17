// Build on Design 019 from Tool PR 12 at 7975cb5. Never edit the input.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {inventorySnapshot} from './inventory.mjs'
const hash = text => createHash('sha256').update(text).digest('hex')
const base = readFileSync('design.html','utf8')
assert.equal(hash(base),'7ea421c3892e16db63cc75ce54e5678355b7fc088af1a4fdd717715ff408d558')

// Two files per page on these fixtures. No IDs in the reusable reader.
function simulate(copy,mode) {
  const entries = Object.entries(copy.files)
  const stamp = {dataset:copy.dataset,revision:'v1'}
  const pages = Math.ceil(entries.length/2)
  let heads = 0
  return {
    head:async()=>({
      ...stamp,links:copy.links,total:entries.length,pages,
      revision:++heads===2 && mode==='moved'?'v2':'v1'
    }),
    page:async(scope,index)=>{
      if(mode==='omitted' && index===1)return undefined
      return {...stamp,index,paths:entries.slice(index*2,index*2+2).map(([path])=>path)}
    },
    read:async(scope,path)=>({
      ...stamp,path,value:copy.files[path],
      revision:mode==='mixed' && path===entries.at(-1)[0]?'v2':'v1'
    })
  }
}
const output = base
  .replace('<option>Orchard · edited agenda',`<option>Orchard · revision changed during read</option>
<option>Orchard · second page omitted</option>
<option>Orchard · revision moved at final check</option>
<option>Orchard · edited agenda`)
  .replace('async function readSource() {',()=>inventorySnapshot.toString()+'\n'+simulate.toString()+`
async function readSource() {
  if (host && 'head' in host) return inventorySnapshot(host)`)
  .replace('    case 8:',`    case 8: return inventorySnapshot(simulate(copy,'mixed'))
    case 9: return inventorySnapshot(simulate(copy,'omitted'))
    case 10: return inventorySnapshot(simulate(copy,'moved'))
    case 11:`)
  .replace('return {dataset:copy.dataset, files:{}, links:[], complete:true}',
    "return inventorySnapshot(simulate({dataset:copy.dataset,files:{},links:[]}))")
  .replace('  return copy\n}',"  return [4,6].includes(demo.querySelector('select').selectedIndex) ? copy : inventorySnapshot(simulate(copy))\n}")
assert.ok(output.includes('case 10:') && output.includes('return [4,6]'))
writeFileSync('review.html',output,{flag:'wx'})
console.log(hash(output))
