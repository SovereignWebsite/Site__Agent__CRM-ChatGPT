// Geometry only. Reject partial or duplicate replay output.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const rows=readFileSync(process.argv[2]||'open.log','utf8').trim().split('\n').map(line=>JSON.parse(line))
const builds=['design','trial','latest','expanded','viewer']
assert.equal(rows.length,60)
function fits(gaps){
  assert.equal(gaps.length,3)
  assert.ok(gaps.every(Number.isFinite))
  return Number(Math.min(...gaps)>=6)
}
for(const build of builds){
  const revised=['latest','expanded','viewer'].includes(build)
  let opened=0, resized=0, long=0
  const widths={}
  for(const width of [320,390,1366]){
    widths[width]=0
    for(const folder of ['crm','board'])for(const linked of [false,true]){
      const row=rows.find(r=>r.width===width&&r.folder===folder&&r.linked===linked&&r.build===build)
      assert.ok(row)
      assert.equal(row.gaps.length,8)
      for(const index of [0,1])for(const mode of ['Enter','Space','click','tap']){
        const item=row.gaps.find(g=>g.mode===mode&&g.index===index)
        assert.ok(item)
        widths[width]+=fits(item.opened)
        if(width!==320&&mode==='Enter')resized+=fits(item.resized)
        else assert.equal(item.resized,null)
      }
      if(revised&&width===320){
        const [top,title,source]=row.tall
        assert.ok(top>=6&&title>=6&&source<0)
        long++
      }
    }
    opened+=widths[width]
  }
  if(revised){
    assert.equal(opened,96)
    assert.equal(long,4)
  }
  if(build==='expanded'||build==='viewer')assert.equal(resized,16)
  console.log(build,widths,'opened',opened+'/96','narrowed',resized+'/16','long',long)
}
