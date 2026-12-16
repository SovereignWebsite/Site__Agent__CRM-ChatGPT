// t-0004 · Same-second activity handovers. Node 24, no network or dependencies.
// Run in scratch space, outside any vault. Arguments are a round 4 Team copy,
// Design's round-5/ties.py and optionally a disposable Building index.html.
// Original files remain unchanged. Only the pinned activity reader executes.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import vm from 'node:vm'

const hash=s=>createHash('sha256').update(s).digest('hex')
const [teamFile,designFile,buildingFile]=process.argv.slice(2)
const read=p=>readFileSync(p,'utf8')
const team=read(teamFile),design=read(designFile)
assert.equal(hash(team),'82f16442bd8f3cd2873fdb9e9ba3e5451b2cf9f947c5870daf1e6963bb630d96')
assert.equal(hash(design),'5567322b557c521787f283ab5980362601837257142b3c979715edafc19ae278')
function replace(text,needle,replacement){
  assert.equal(text.split(needle).length,2,'Review changed input near '+needle.slice(0,50))
  return text.replace(needle,()=>replacement)
}

// The reader captures the enumerated path, not a path claimed by a report.
// Use the same sorted array for summary, cards and latest-per-role selection.
function orderReports(rows,roles){
  const rank=new Map(roles.map((role,i)=>[role,i]))
  return [...rows].sort((a,b)=>b.time-a.time ||
    rank.get(a.role)-rank.get(b.role) ||
    (a.path<b.path?-1:a.path>b.path?1:0))
}
function handovers(batch){
  const latest=batch.filter(x=>!x.failed && x.time===batch[0]?.time)
  const incomplete=batch.some(x=>x.failed)
  if(!latest.length)return 'Next · unknown'
  if(latest.length===1&&!incomplete)return 'Next · '+(latest[0].to||'Unassigned')
  const pairs=latest.map(x=>x.role+' → Next · '+(x.to||'Unassigned'))
  if(incomplete)pairs.push('Incomplete · Next · unknown')
  return pairs.join(' / ')
}
const base=team.split('<script>')[1].split('</script>')[0]
let reader=replace(base,'function summary(',orderReports.toString()+'\n'+handovers.toString()+'\nfunction summary(')
reader=replace(reader,'const sorted=[...batch].sort((a,b)=>b.time-a.time||a.role.localeCompare(b.role))','const sorted=batch')
const start=reader.indexOf('  const latest=sorted[0]'),end=reader.indexOf('\n}',start)
assert(start>=0&&end>start)
reader=reader.slice(0,start)+"  return [...states,handovers(sorted)].join(' / ')"+reader.slice(end)
reader=replace(reader,'found.push(x)}catch{errors++;found.push({role:', 'found.push({...x,path:p,failed:false})}catch{errors++;found.push({path:p,role:')
reader=replace(reader,'rows=found.sort((a,b)=>b.time-a.time||a.role.localeCompare(b.role))','rows=orderReports(found,config.roles)')

// Synthetic shadow reader. Pin the clock and vary only completion order.
async function replay(script,first,roles,fail=false){
  const nodes=new Map()
  function node(id){
    if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',setAttribute(){},removeAttribute(){},
      replaceChildren(){this.innerHTML=''},querySelectorAll(){return []}})
    return nodes.get(id)
  }
  const root={getElementById:node}
  const document={getElementById:()=>({attachShadow:()=>root})}
  const files=new Map(),order=[]
  const recipients={design:'dev',dev:'conductor'}
  const prefix='crm/activity/'
  for(const [role,to] of Object.entries(recipients)){
    const path=prefix+role+'/20261216T024104Z.json'
    files.set(path,JSON.stringify({schema:'crm.activity/1',role,to,task:'example',at:'2026-12-16T02:41:04Z',
      completed:'Checked '+role,remaining:'',next:'Review '+role,evidence:'',path:'ignored'}))
  }
  const vfs={
    list:async()=>[...files.keys(),...files.keys()].map(path=>({path})),
    async readText(path){
      if(path===prefix+'view.json')return JSON.stringify({title:'Activity',source:'Test',roles,minutes:[0,15,30],interval:2,hours:12})
      const role=path.split('/')[2]
      if(role!==first)await wait(40)
      order.push(role)
      if(fail && role==='dev')throw Error('failed read')
      return files.get(path)
    }}
  const context={document,window:{sg:{vfs}},Date:class extends Date{static now(){return Date.parse('2026-12-16T04:10Z')}}}
  const update=vm.runInNewContext(replace(script,'if(window.sg?.vfs)update();else host.hidden=true;','return update;'),context)
  await update()
  assert.deepEqual(order,[first,first==='design'?'dev':'design'])
  const html=node('result').innerHTML
  const body=[...html.matchAll(/<details[^>]*>([\s\S]*?)<\/details>/g)][2][1]
  const label=body.split('</summary>')[0]
  const cards=[...body.matchAll(/<strong>(\w+) · example<\/strong>.*?<b>Next · (\w+)<\/b>/g)].map(m=>m.slice(1))
  return {label,cards,latest:html.split('<h3>Hour by hour')[0],html}
}
const standard=['conductor','design','dev']
const control=await replay(base,'dev',standard)
assert.match(control.label,/Next · unknown/)
console.log('CONTROL round 4 keeps cards but omits both recipients in the summary')
for(const roles of [standard,['dev','conductor','design']]){
  const a=await replay(reader,'design',roles),b=await replay(reader,'dev',roles)
  assert.deepEqual(a,b)
  const pairs=roles.filter(r=>r!=='conductor').map(r=>[r,r==='dev'?'conductor':'dev'])
  assert.deepEqual(a.cards,pairs)
  assert(a.label.includes(pairs.map(([role,to])=>role+' → Next · '+to).join(' / ')))
  assert.match(a.label,/conductor · no report/)
  console.log('PASS summary / cards / latest / full result',JSON.stringify(pairs))
}
const partial=await replay(reader,'dev',standard,true)
assert.match(partial.label,/dev · unreadable.*design → Next · dev.*Next · unknown/)
assert.deepEqual(partial.cards,[['design','dev']])
const rows=[{time:1,role:'dev',path:'b'},{time:1,role:'dev',path:'a'},{time:2,role:'design',path:'c'}]
assert.deepEqual(orderReports(rows,standard).map(x=>x.path),['c','a','b'])
assert.deepEqual(rows.map(x=>x.path),['b','a','c'])
assert.equal(handovers([{time:2,to:'dev'},{time:1,to:'design'}]),'Next · dev')
assert.equal(handovers([{time:2,to:''}]),'Next · Unassigned')
console.log('PASS partial failure, path tie, time precedence, unassigned, immutable input')

const output={'team.html':replace(team,base,reader)}
if(buildingFile){
  const building=read(buildingFile)
  assert(hash(building).startsWith('c1581f736210cbf9'),'Expected Design’s Building snapshot. Review other revisions first.')
  const candidates=[...building.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
    .filter(s=>hash(s)==='3ac9db92f06045b972d12bfc4e2e151c71163775c11b666a3237bfb2045627f7')
  assert.equal(candidates.length,1,'Review the Building reader before applying this change')
  output['building.html']=replace(building,candidates[0],reader)
}
let keyboard=buildingFile?design:replace(design,"for app in ['team','building']:","for app in ['team']:")
if(!buildingFile)keyboard=replace(keyboard,'team.html and building.html','team.html')
keyboard=replace(keyboard,'            a,z=snapshots',`            a,z=snapshots
            assert a==z, 'Summary, cards or latest changed on reversed completion'
            assert a[1]==[['design','dev'],['dev','conductor']]
            assert 'design → Next · dev / dev → Next · conductor' in a[0]
            assert 'conductor · no report' in a[0]`)
output['ties-check.py']=keyboard
const directory=mkdtempSync('ties-')
for(const [file,data] of Object.entries(output)){
  writeFileSync(directory+'/'+file,data,{flag:'wx'})
  console.log(directory+'/'+file,hash(data))
}
