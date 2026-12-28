// Aggregate complete runs only, even if logs from individual builds were joined.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const files=process.argv.slice(2)
assert.equal(files.length,4,'expected logs for earlier pair, revised pair, single, single with channel')
const builds=['dev','focus','dev-fallback','focus-fallback']
const widths=['390','320','1366']
for(const [index,file] of files.entries()){
  const pair=index<2
  const cases=pair?['tap','escape','depart','lost','filter','second']:['lost','normal','stay']
  const pending=new Set()
  for(const build of builds) for(const w of widths) for(const mode of cases)
    for(const permission of pair?['default','externalLinks']:[''])
      pending.add([build,w,mode,permission].join(' '))
  const counts=Object.fromEntries(cases.map(mode=>[mode,pair?{runs:0,rejected:0}:{runs:0,inserted:0}]))
  for(const line of readFileSync(file,'utf8').split(/\r?\n/)){
    if(!/^(PASS|REPRO) /.test(line)) continue
    const [status,build,w,mode,field,...rest]=line.split(' ')
    assert.ok(pending.delete([build,w,mode,pair?field:''].join(' ')),line)
    const row=counts[mode]
    row.runs++
    if(pair){
      assert.deepEqual(rest,status==='REPRO'?['rejected']:[])
      row.rejected+=Number(status==='REPRO')
    }else{
      assert.equal(rest.length,0)
      assert.ok(['0','1'].includes(field))
      row.inserted+=Number(field)
    }
    if(index%2===1) assert.equal(status,'PASS',line)
  }
  assert.deepEqual([...pending],[])
  console.log(file)
  console.table(counts)
}
