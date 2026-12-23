// Read the JSON lines emitted by switch.mjs. Keep known misses in the controls visible.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const rows=readFileSync(process.argv[2] || 'switch.log','utf8').trim().split('\n').map(line=>JSON.parse(line))
const modes=['Enter','Space','click','tap']
for(const build of ['latest','combined','design','trial']){
  const tests=rows.filter(row=>row.build===build)
  assert.equal(tests.length,12)
  const totals=modes.map(()=>0)
  for(const folder of ['crm','board'])for(const width of [320,390,1366])for(const linked of [false,true]){
    const row=tests.find(r=>r.folder===folder&&r.width===width&&r.linked===linked)
    assert.ok(row)
    for(const [i,mode] of modes.entries()){
      const gaps=row.gaps[mode]
      assert.ok(gaps.length===2&&gaps.every(Number.isFinite))
      if(Math.min(...gaps)>=6)totals[i]++
    }
  }
  const passed=totals.reduce((a,b)=>a+b,0)
  console.log(build, modes.map((m,i)=>m+' '+totals[i]+'/12').join(', '), 'total',passed+'/48')
  if(build==='design'||build==='trial')assert.equal(passed,48)
}
