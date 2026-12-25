import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const key=r=>[r.folder,r.surface,r.width].join('/')
function load(name) {
  const rows=readFileSync('round111/'+name+'.jsonl','utf8').trim().split('\n').map(JSON.parse)
  const index=new Map(rows.map(r=>[key(r),r]))
  assert.equal(index.size,24)
  assert.equal(rows.length,index.size)
  for(const r of rows){
    assert.deepEqual(r.samples.map(s=>s.variant),['initial','long'])
    for(const sample of r.samples){
      assert.ok(sample.visible && sample.height>=44 && sample.edge>0)
      if(name==='combined'){
        assert.equal(sample.overflow,0)
        assert.deepEqual(sample.hits,[])
      }
    }
  }
  return index
}
const base=load('base')
const combined=load('combined')
assert.deepEqual(new Set(base.keys()),new Set(combined.keys()))
const table=[]
for(const width of [320,390,760,1366]){
  const rows=[...base.values()].filter(r=>r.width===width)
  assert.equal(rows.length,6)
  const overlap=rows.filter(r=>r.samples[0].hits.some(([id,x,y])=>id==='sub' && x>0 && y>0))
  const overflow=rows.filter(r=>r.samples[1].overflow>0)
  table.push({width,metadataOverlap:overlap.length,longNameOverflow:overflow.length,
    maxOverflowPx:Math.max(...rows.map(r=>r.samples[1].overflow)),combinedPassed:rows.length*2})
}
console.table(table)
