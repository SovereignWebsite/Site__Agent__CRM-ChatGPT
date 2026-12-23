import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function sessions(file,builds){
  const rows=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
  assert.equal(rows.length,12*builds.length,file)
  return builds.map(build=>{
    const runs=rows.filter(r=>r.build===build)
    for(const width of [320,390,1366])for(const folder of ['crm','board'])for(const linked of [false,true])
      assert.ok(runs.some(r=>r.width===width&&r.folder===folder&&r.linked===linked),file+' '+build)
    return runs
  })
}
for(const rows of sessions('press.log',['current','design','fixed','grouped'])){
  const {build}=rows[0]
  const controls=['fixed','grouped'].includes(build)?['title','compare','cancel']:['title']
  const guarded=['grouped','design'].includes(build)
  for(const row of rows){
    assert.ok(row.restored)
    assert.deepEqual(row.selected,build==='grouped'?[1]:[0])
    assert.equal(row.checks.length,6*controls.length)
    for(const control of controls)for(const gap of [0,4,10])for(const top of [true,false]){
      const c=row.checks.find(q=>q.control===control&&q.gap===gap&&q.top===top)
      assert.ok(c)
      assert.equal(c.ok,guarded||gap===10,JSON.stringify(c))
      assert.equal(c.delta,guarded||gap===10?0:(top?-1:1)*(8-gap),JSON.stringify(c))
    }
  }
  for(const control of controls){
    const tests=rows.flatMap(r=>r.checks.filter(c=>c.control===control))
    console.log(build,control,tests.filter(c=>c.ok).length+'/72 activated')
  }
  console.log(build,rows.filter(r=>r.selected[0]===1).length+'/12 last task open')
}
for(const rows of sessions('switch.log',['design','grouped'])){
  assert.equal(rows.flatMap(r=>Object.values(r.gaps)).filter(pair=>Math.min(...pair)>=6).length,48)
}
for(const r of sessions('group.log',['grouped'])[0]){
  assert.deepEqual(r.retained,{paste:false,verdict:false})
  assert.equal(r.gaps.filter(pair=>Math.min(...pair)>=6).length,2)
}
for(const r of sessions('ax.log',['grouped'])[0])assert.deepEqual([r.exact,r.normalized,r.different],[1,4,4])
const drafts=new Set(readFileSync('draft.log','utf8').trim().split('\n'))
for(const width of [320,390,1366])for(const folder of ['crm','board'])for(const entry of ['direct','linked'])
  assert.ok(drafts.has(['grouped',folder,width,entry,'PASS'].join(' ')))
console.log('Switching, collapse, reopen, draft recovery and accessibility checks passed.')
