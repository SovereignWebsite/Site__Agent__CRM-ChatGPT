// Check the pinned Chromium 138 observations separately from browser pass/fail.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

for(const path of ['long-toolbar-1.html','long-turn-1.html']){
  const head=readFileSync(path,'utf8').split('<title>')[0]
  const policy=head.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)
  assert.ok(policy, path+' missing CSP')
  assert.ok(policy[1].split(';').some(s=>s.trim()==="script-src 'unsafe-inline'"),
    path+' unexpected script policy')
}

const lines=readFileSync(process.argv[2],'utf8').trim().split(/\r?\n/)
const delay=lines.indexOf('PASS injected delay')
const blocked=lines.indexOf('PASS injected blocked')
assert.ok(delay>0 && blocked>delay,'missing movement controls')
assert.match(lines[delay-1],/^control board subvaults\/crm-ui\/ 320 ArrowDown 40 .* 10 10$/)
// The injected delay repeats a real position. Do not count it twice.
const rows=lines.slice(blocked+1)
for(const [variant,count] of [['control',40],['trial',72]]){
  const positions=rows.filter(line=>line.startsWith(variant+' ') && !line.includes(' positions '))
  assert.ok(rows.includes(variant+' positions '+count))
  assert.equal(positions.length,count)
  const seen=new Set()
  for(const line of positions){
    const fields=line.split(' ')
    const key=fields.slice(1,5).join(' ')
    assert.ok(!seen.has(key),'duplicate '+key)
    seen.add(key)
    if(fields[4]==='ArrowDown'){
      assert.equal(fields[5],'40',line)
      assert.deepEqual(fields.slice(-2),['10','10'],line)
    }
  }
  for(const root of ['crm','board']) for(const base of ['subvaults/crm-ui/','crm-ui-fallback/'])
    for(const width of [320,390]) assert.ok(seen.has([root,base,width,'ArrowDown'].join(' ')))
  console.log('PASS',variant,count,'distinct positions, 8 keys moved 40 px, both gaps 10 px')
}
