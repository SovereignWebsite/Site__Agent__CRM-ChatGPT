import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

function runs(file,builds) {
  const data=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
  assert.equal(data.length,12*builds.length,file)
  return builds.map(build=>{
    const group=data.filter(r=>r.build===build)
    for(const width of [320,390,1366])for(const folder of ['crm','board'])for(const linked of [true,false])
      assert.ok(group.some(r=>r.folder===folder&&r.width===width&&r.linked===linked),file+' '+build)
    return group
  })
}
const visible=g=>g.every(Number.isFinite)&&Math.min(...g)>=6
for(const rows of runs('close.log',['viewer','current','editor','only','revised','trial','fixed'])){
  const {build}=rows[0]
  const gaps=rows.flatMap(r=>r.gaps)
  const retained=rows.flatMap(r=>Object.values(r.retained))
  const closed=gaps.filter(visible).length
  assert.equal(gaps.length,24)
  assert.equal(retained.length,['viewer','current'].includes(build)?0:24)
  assert.equal(closed,['current','trial','fixed'].includes(build)?24:0)
  assert.equal(retained.filter(Boolean).length,['editor','revised','trial'].includes(build)?24:0)
  console.log(build,'title visible',closed+'/24','old state cleared',retained.length?retained.filter(x=>!x).length+'/24':'n/a')
}
for(const rows of runs('switch.log',['current','fixed'])){
  assert.equal(rows.flatMap(r=>Object.values(r.gaps)).filter(visible).length,48)
}
const opened=runs('open.log',['current'])[0].flatMap(r=>r.gaps)
assert.equal(opened.filter(g=>visible(g.opened)).length,96)
assert.equal(opened.filter(g=>g.resized&&visible(g.resized)).length,16)
for(const r of runs('accessible.log',['fixed'])[0])assert.deepEqual([r.exact,r.normalized,r.different],[1,4,4])
const drafts=new Set(readFileSync('draft.log','utf8').trim().split('\n'))
for(const width of [320,390,1366])for(const folder of ['crm','board'])for(const entry of ['direct','linked'])
  assert.ok(drafts.has(['fixed',folder,width,entry,'PASS'].join(' ')))
console.log('Switches, openings, narrowing, draft recovery and accessible comparisons passed.')
