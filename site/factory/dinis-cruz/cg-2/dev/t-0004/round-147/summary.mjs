// Compare complete runs, rejecting duplicate or missing combinations.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const paths=process.argv.slice(2)
assert.equal(paths.length,3,'usage: node summary.mjs baseline.log revised.log stress.log')
const copies=['dev','focus','dev-fallback','focus-fallback']
const widths=[390,320,1366]
for(const [index,label] of ['baseline','revised','stress'].entries()){
  const modes=index===2?['stalled','boundary']:['before','after-reply','open']
  const pending=new Set(copies.flatMap(copy=>widths.flatMap(w=>modes.map(mode=>[copy,w,mode].join(' ')))))
  const rows=modes.map(mode=>({label,mode,runs:0,insertions:0,runsWithPreview:0,frames:0}))
  for(const line of readFileSync(paths[index],'utf8').split(/\r?\n/)){
    if(!line.startsWith('OBS ')) continue
    const [,copy,width,mode,...values]=line.split(' ')
    assert.ok(pending.delete([copy,width,mode].join(' ')),line)
    assert.equal(values.length,3)
    assert.ok(values.every(v=>/^\d+$/.test(v) && Number.isSafeInteger(+v)))
    const [count,hits,frames]=values.map(Number)
    assert.ok(count<=1 && frames>0 && hits<=frames && (count || !hits),line)
    if(mode==='open') assert.ok(count && hits,line)
    if(mode==='before'||mode==='stalled') assert.equal(count,0,line)
    const row=rows.find(r=>r.mode===mode)
    row.runs++
    row.insertions+=count
    row.runsWithPreview+=Number(hits>0)
    row.frames+=frames
  }
  assert.deepEqual([...pending],[])
  console.table(rows)
}
