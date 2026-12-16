// t-0004 • 2026-12-16 • Dev copy experiment for Design and Conductor
// Node 24. From scratch space run node round2.mjs /path/to/team-copy
// Only reads the pinned public inputs. Creates a NEW directory in the current
// working directory. Do not run from a vault. No host API or live writer.
// In the output run python3 offline.py > offline.html and open it for r1.
// Run node fixture.mjs seed cold && node fixture.mjs check cold for r2.
// Use Design's round-2/isolation.py with the output preview.html at both widths.
// Known tradeoff: Reload discards unbound drafts even if the name stayed
// the same. The original browser.cjs expects retention across an unverified
// reload. Use this script's explicit same-binding case for that contract.
// No deployment, owner approval, or independent read-back is implied.
// Optional second argument: a reviewed local copy of crm/site/writeresult.mjs
// from Site__Tool__CRM dev (blob 4fa4d3179) for the PR 4 removal regression.
// Serve neither file as a replacement for the conductor's integrated UI.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {resolve,relative,join} from 'node:path'

assert(process.argv[2],'Pass the path to a team copy')
const team=resolve(process.argv[2] || '.')
assert(/^\.\.(?:[\\/]|$)/.test(relative(team,process.cwd())), 'Choose scratch space outside the input')
function read(path,sha){
  const bytes=readFileSync(join(team,path))
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,'Review changed '+path)
  return bytes.toString()
}
function edit(src,old,value){
  assert.equal(src.split(old).length,2,'Expected a unique anchor '+old)
  return src.replace(old,()=>value)
}
const pilot=(name,sha)=>read('dev/t-0004/'+name,sha)
let ui=pilot('preview.html','af87f6e0d363cbaddfc4416c8a979c5f58bc6c9ef29ab0cd726ab57f3fedd61c')
const original=ui
let fixture=pilot('fixture.mjs','e1e441c340ae9b25d0a5fa3b382e0ea14e45a1b742c7213bf2b5e4da0462e4c7')
let offline=pilot('offline.py','67171e8e94c2bc163089c74b6a1e1bd212494ed3aaacddbbbbabbb6f94edf97b')
let teamUI=read('index.html','109f32fc6d178a0572fd8bea668d48134579dfe9cd37a1c70dc5bdf47de1297f')
const adapter=pilot('adapter.mjs','0db4a3b9853eed50f526f6c75eedcbab385151350e6862d2da2d1e1f983049a0')
const board=pilot('board.mjs','44b994405ed35452fa6e742b85549c724ba6052ae799eaccab3b5e99eb75f96b')

// A caller can supply a trusted binding only if the reader is pinned for
// the entire read. The current bridge provides no such guarantee. Never use
// a display name, task ID, or revision timestamp to identify a vault.
ui=edit(ui,'async function load(){',`let binding=null;
async function load(trustedSource=null){
 const nextSource=snapshot?'offline-r1':typeof trustedSource==='string'?trustedSource.trim():null;
 if(!nextSource || nextSource!==binding){
   drafts.clear();
   stage=$('#q').value=$('#owner').value=$('#focusBy').value='';
 }
 binding=nextSource;
 if(dialog.open)dialog.close();
 tasks=[];decisions=[];notes=[];paths=[];
 $('#items').replaceChildren();$('#counts').replaceChildren();
 $('#name').textContent='Opening tasks…';$('#count').textContent='';
`)
ui=edit(ui,"$('#refresh').onclick=load;", "$('#refresh').onclick=()=>load();")
ui=edit(ui,'Any previous view is stale.','Previous results cleared.')
ui=edit(ui,'>Reload</button>', '>Reload</button><small> Copy any draft before reloading. Unverified sources reset drafts.</small>')
offline=edit(offline,'F18 · Synthetic review','F18 · r1 · Before D1 answer')
fixture=edit(fixture,"const source={vault:'fixture',id:'r1',at,", "const source={vault:'fixture',id:'r1',revision:'r2',at:now,")
fixture=edit(fixture,"name:'Synthetic R1'", "name:'F18 · r2 · After D1 answer'")
fixture=edit(fixture,"const out=project({...JSON.parse(fs.readFileSync(root+'/request.json')),tasks},true)",`
 const request=JSON.parse(fs.readFileSync(root+'/request.json'))
 assert.equal(request.revision,'r2')
 assert.equal(request.at,now)
 assert.equal(read().updated_at,now)
 console.log('F18 r2 · After D1 answer')
 const out=project({...request,tasks},true)`)

// The filename locates a failed read. It never counts as a report.
// A later successful refresh reconstructs the hour from scratch.
function pathTime(path){
  const [d,t]=path.split('/').pop().slice(0,15).split('T')
  return Date.parse(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)+'T'+t.slice(0,2)+':'+t.slice(2,4)+':'+t.slice(4)+'Z')
}
function summary(roles,batch,scheduled,config,start,observed){
  const sorted=[...batch].sort((a,b)=>b.time-a.time||a.role.localeCompare(b.role))
  if(!sorted.length&&!scheduled)return 'Pause · no planned start'
  const states=roles.map(role=>{
    const reports=sorted.filter(x=>x.role===role)
    const failed=reports.filter(x=>x.failed).length
    const n=reports.length-failed
    const minute=config.minutes[config.roles.indexOf(role)]
    const missing=!scheduled?'no planned start':start+minute*60000>observed?'upcoming':'no report'
    return role+' · '+([n?n+' report'+(n===1?'':'s'):'',failed?'unreadable':''].filter(Boolean).join(', ')||missing)
  })
  const latest=sorted[0]
  const actors=new Set(sorted.filter(x=>x.time===latest?.time).map(x=>x.to))
  const next=sorted.some(x=>x.failed)||actors.size!==1?'unknown':latest.to||'unknown'
  return [...states,'Next · '+next].join(' / ')
}
teamUI=edit(teamUI,'function entry(x){',pathTime.toString()+'\n'+summary.toString()+'\nfunction entry(x){')
teamUI=edit(teamUI," if(!x)return '';"," if(!x)return '';\n if(x.failed)return '<article>'+E(x.role)+' · Unreadable at '+fmt(x.time)+'. Refresh to retry.</article>';")
teamUI=edit(teamUI,'+data.length+\' reports\'',"+data.filter(x=>!x.failed).length+' reports'")
teamUI=edit(teamUI,teamUI.split('\n').find(s=>s.startsWith(' const status=batch.')),
 ' const status=summary(roles,batch,starts.length>0,cfg,t,loaded);')
teamUI=edit(teamUI,'found.push(x)}catch{errors++}',`if(x.time!==pathTime(p))throw Error();
 found.push(x)}catch{errors++;found.push({role:p.split('/')[2],time:pathTime(p),failed:true})}`)
teamUI=edit(teamUI,'rows=found.sort((a,b)=>b.time-a.time)','rows=found.sort((a,b)=>b.time-a.time||a.role.localeCompare(b.role))')
teamUI=edit(teamUI,"rows.length?'Latest report · '+fmt(rows[0].time):'No recent reports found'",
 "rows.some(x=>!x.failed)?'Latest report · '+fmt(rows.find(x=>!x.failed).time):issues?'Reports unavailable':'No recent reports found'")

const cfg={roles:['conductor','design','dev'],minutes:[0,15,30]}
const at=pathTime('20261216T024104Z.json'),hour=Date.parse('2026-12-16T02:00Z'),now=Date.parse('2026-12-16T04:10Z')
const row={time:at,role:'conductor',completed:'',to:'design'}
const status=batch=>summary(cfg.roles,batch,true,cfg,hour,now)
assert.equal(at,Date.parse('2026-12-16T02:41:04Z'))
assert.equal(status([row]),'conductor · 1 report / design · no report / dev · no report / Next · design')
assert.match(status([{...row,failed:true}]),/conductor · unreadable.*Next · unknown/)
assert.match(summary(cfg.roles,[],true,cfg,now-600000,now),/design · upcoming.*dev · upcoming/)
assert.match(summary(cfg.roles,[],false,cfg,hour+3600000,now),/^Pause/)
const other={...row,time:at+1000,role:'design',to:'dev'}
assert.equal(status([row,other]),status([other,row]))
assert.match(status([row,other]),/Next · dev/)
assert.match(status([row,{...other,time:at}]),/Next · unknown/)
const out=mkdtempSync('t-0004-')
for(const [path,data] of Object.entries({'preview.html':ui,'team.html':teamUI,'fixture.mjs':fixture,'offline.py':offline,'adapter.mjs':adapter,'board.mjs':board}))
  writeFileSync(join(out,path),data,{flag:'wx'})
console.log('PASS hourly projection. Review copies in',out)

// Exercise the pinned page handlers with synthetic data and a minimal DOM.
// These checks cover logic only. Use Chromium separately for layout and focus.
import vm from 'node:vm'
import {pathToFileURL} from 'node:url'
import {webcrypto} from 'node:crypto'
function mock(){
  const nodes=new Map()
  function node(id){
    if(!nodes.has(id))nodes.set(id,{value:'',textContent:'',innerHTML:'',disabled:false,
      append(){},replaceChildren(){this.innerHTML=''},select(){},
      showModal(){this.open=true},close(){this.open=false;this.onclose?.()}})
    return nodes.get(id)
  }
  const root={getElementById:node}
  const document={querySelector:node,querySelectorAll:()=>[],createElement:()=>({}),
    getElementById:()=>({attachShadow:()=>root})}
  return {node,document}
}
const script=html=>html.split('<script>')[1].split('</script>')[0]
async function switchTest(html,minute,first,second){
  const {node,document}=mock()
  const task={schema:'crm.task/1',id:'t1',title:'Orchard',owner:'Owner',stage:'working',
    updated_at:'2026-12-16T01:00:00Z',next_step:'Check Orchard'}
  const vfs={list:async()=>[{path:'crm/tasks/t1.json'}],
    readText:async p=>JSON.stringify(p==='manifest.json'?{name:'Same display name'}:task)}
  const ctx=vm.createContext({document,window:{sg:{vfs}},crypto:webcrypto})
  const api=vm.runInContext(script(html).split('load().finally')[0]+';({load,open:()=>openTask(tasks[0])})',ctx)
  await api.load(first)
  api.open()
  node('#requester').value='Tester'
  node('#why').value='Orchard only'
  node('#change').oninput()
  node('#make').onclick()
  const old=JSON.parse(node('#out').value)
  node('dialog').close()
  node('#out').value=''
  node('#make').disabled=false
  task.updated_at='2026-12-16T01:'+minute+':00Z'
  if(!first||first!==second)Object.assign(task,{title:'Harbour',next_step:'Check Harbour'})
  await api.load(second)
  api.open()
  if(first&&first===second){
    assert(node('#make').disabled)
    assert.match(node('#feedback').textContent,/Source changed/)
    return
  }
  const mixed=node('#why').value.includes('Orchard')
  if(mixed){
    if(minute==='00'){
      node('#make').onclick()
      assert.match(node('#out').value,/Orchard/)
    }else assert(node('#make').disabled)
    return true
  }
  assert.equal(node('#requester').value,'')
  assert.equal(node('#next').value,'Check Harbour')
  node('#why').value='Harbour only'
  node('#requester').value='New tester'
  node('#change').oninput()
  node('#make').onclick()
  const proposal=JSON.parse(node('#out').value)
  assert.notEqual(proposal.operation,old.operation)
  assert(!JSON.stringify(proposal).includes('Orchard'))
  return false
}
for(const minute of ['00','01']){
  assert.equal(await switchTest(original,minute),true)
  assert.equal(await switchTest(ui,minute),false)
  assert.equal(await switchTest(ui,minute,'one','two'),false)
}
await switchTest(ui,'01','one','one')
console.log('PASS baseline reproduced, both timestamps isolated, known-source stale export blocked')

const {apply}=await import(pathToFileURL(resolve(out,'adapter.mjs')))
const record={id:'t1',owner:'Owner',updated_at:'2026-12-16T02:00:00Z',stage:'waiting',history:[]}
const before=JSON.stringify(record)
let calls=0
const store={actor:'Owner',writable:true,latest:async()=>({record,version:2}),compareAndSwap:async()=>{calls++;return true}}
const stale={schema:'crm.change-proposal/1',id:'t1',owner:'Owner',base:'2026-12-16T01:00:00Z',
  requester:'Tester',stage:'working',reason:'Review',next_step:'Check',operation:'old'}
await assert.rejects(apply(store,stale,'2026-12-16T03:00:00Z'),/stale base/)
assert.equal(calls,0)
assert.equal(JSON.stringify(record),before)
console.log('PASS stale proposal, zero writes, unchanged state')

const {node,document}=mock()
const path='crm/activity/conductor/20261216T024104Z.json'
let reject=true
const vfs={list:async()=>[{path}],readText:async p=>{
  if(p.endsWith('view.json'))return JSON.stringify({...cfg,interval:2,hours:12,source:'Fixture',title:'Activity'})
  if(reject)throw Error('read failed')
  return JSON.stringify({...row,schema:'crm.activity/1',at:new Date(at).toISOString(),
    task:'t-0003',remaining:'',next:'Check',evidence:''})
}}
const context={document,window:{sg:{vfs}},Date:class extends Date{static now(){return now}}}
const update=vm.runInNewContext(edit(script(teamUI),'if(window.sg?.vfs)update();else host.hidden=true;','return update;'),context)
await update()
assert.match(node('result').innerHTML,/02:00[^<]*<\/b>[^<]*conductor · unreadable[^<]*Next · unknown/)
assert.match(node('result').innerHTML,/design · upcoming.*dev · upcoming/)
reject=false
await update()
assert(node('result').innerHTML.includes(status([row])))
assert(node('result').innerHTML.includes('No change reported'))
assert(!node('result').innerHTML.includes('unreadable'))
console.log('PASS failed 02:41 read, retry and no-change report at 04:10 London')

if(process.argv[3]){
  const source=readFileSync(process.argv[3])
  assert.equal(createHash('sha256').update(source).digest('hex'),
    '2395c5f316f6ebbd922548c1a8682e3831d5aea7ffdee1aafc9f179d10458a2e','Review changed comparator')
  const {sortBack}=await import('data:text/javascript;base64,'+source.toString('base64'))
  const link='synthetic/link.json',files=[{path:link,text:null}]
  const readBack=async()=>{throw Error('offline')}
  // Mirror the catch in app.js for an entire rejected read.
  const back=await readBack().catch(()=>({}))
  assert.deepEqual(sortBack(files,back),{unknown:[link],confirmed:[],differs:[]})
  assert.deepEqual(sortBack(files,{[link]:null}).confirmed,[link])
  console.log('PASS rejected read leaves removal unconfirmed, explicit absence confirms')
}
