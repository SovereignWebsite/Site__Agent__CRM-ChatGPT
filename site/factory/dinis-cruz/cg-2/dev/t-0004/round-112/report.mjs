import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const load=mode=>{
  const rows=readFileSync(mode+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  assert.equal(rows.length,12)
  const cases=new Map(rows.map(r=>[[r.folder,r.width,r.surface].join('/'),r]))
  assert.equal(cases.size,12)
  return cases
}
const original=load('original'), revised=load('revised'), delayed=load('delayed')
for(const batch of [revised,delayed]){
  assert.deepEqual(new Set(original.keys()),new Set(batch.keys()))
  for(const row of batch.values()){
    for(const key of ['portrait','rotated','expanded','restored']){
      const box=row[key]
      assert.ok(box.visible && box.focused && box.edge>0)
    }
  }
}
const summary=[]
for(const [key,row] of original){
  assert.ok(row.rotated.focused && !row.rotated.visible)
  summary.push({case:key,initialTop:row.rotated.top,landscapeHeight:row.width,
    revisedTop:revised.get(key).rotated.top,delayedTop:delayed.get(key).rotated.top})
}
console.table(summary)
for(const [mode,data] of Object.entries({original,revised,delayed})){
  const hidden=key=>[...data.values()].filter(r=>!r[key].visible).length
  console.log(mode,'clipped in portrait, landscape, expanded, restored',
    ...['portrait','rotated','expanded','restored'].map(hidden))
}
