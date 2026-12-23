// Summarise the geometry captured by matrix.mjs without storing any task text.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const inputs=process.argv.slice(2)
assert.ok(inputs.length,'Pass the output of matrix.mjs or shared-matrix.mjs')
const records=inputs.flatMap(file=>readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line)))
const fits=([above,below])=>Number(above>=6 && below>=6)
for(const build of new Set(records.map(x=>x.build))){
  const runs=records.filter(x=>x.build===build)
  const keys=new Set(runs.map(r=>[r.width,r.folder,r.linked].join('/')))
  assert.equal(keys.size,12)
  assert.equal(runs.length,12)
  for(const width of [320,390,1366]){
    const group=runs.filter(r=>r.width===width)
    assert.equal(group.length,4)
    const total=[0,0,0,0]
    for(const {steps,baseline} of group){
      assert.equal(baseline.length,4)
      assert.deepEqual(steps.map(x=>x[0]),['count','second','first','skip','refresh','open'])
      for(const box of baseline)total[0]+=fits(box)
      for(const [,before,short,restored] of steps){
        total[1]+=fits(before)
        total[2]+=fits(short)
        total[3]+=fits(restored)
      }
    }
    if(build==='resize'||build==='shared')assert.deepEqual(total,[16,24,24,24])
    console.log(build,width,'return',total[0]+'/16','before',total[1]+'/24','short',total[2]+'/24','restored',total[3]+'/24')
  }
}
