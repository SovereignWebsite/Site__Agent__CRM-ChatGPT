// Node 24. Run in a new scratch directory outside any vault.
// node combined.mjs [team-copy/index.html design-copy/combined.py [building-copy/index.html]]
// Use --demo to build an offline exercise in a new directory.
// No arguments runs the synthetic checks alone. No host or network access.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
const hash=data=>createHash('sha256').update(data).digest('hex')
const read=path=>readFileSync(path,'utf8')
const js=read(new URL('./activity-reader.js',import.meta.url))
assert.equal(hash(js),'7b58016519487733b3d30107a595aee462e88442b26f5e6abfd857df15bdeac0','Review changed reader before testing')

// Exercise the actual shadow reader with synthetic files and a narrow DOM
// substitute. No script from the rest of the application runs here.
function harness(source){
  const elements=new Map()
  const root={activeElement:null,getElementById:node}
  const document={getElementById:()=>({attachShadow:()=>root})}
  function node(id){
    if(!elements.has(id))elements.set(id,{
      id,value:'',textContent:'',disabled:false,attrs:new Map(),
      setAttribute(k,v){this.attrs.set(k,v)},removeAttribute(k){this.attrs.delete(k)},
      focus(){root.activeElement=this}
    })
    return elements.get(id)
  }
  let rows=[],markup=''
  const result=node('result')
  Object.defineProperty(result,'innerHTML',{
    get:()=>markup,
    set(value){
      if(rows.some(r=>r.summary===root.activeElement))root.activeElement=null
      markup=value
      rows=Array.from(value.matchAll(/<details([^>]*)>([\s\S]*?)<\/details>/g),([,attrs,body])=>{
        const summary={focus(){root.activeElement=this}}
        return {summary,body,open:attrs.includes(' open'),dataset:{hour:attrs.match(/data-hour="(\d+)"/)?.[1]},
          querySelector:()=>summary}
      })
    }
  })
  result.replaceChildren=()=>{result.innerHTML=''}
  result.querySelectorAll=()=>rows
  result.querySelector=sel=>rows.find(r=>r.dataset.hour===sel.match(/"(\d+)"/)[1])?.summary
  let time=Date.parse('2026-12-16T04:10Z')
  const window={sg:{}}
  const update=vm.runInNewContext(source.replace('if(window.sg?.vfs)update();else host.hidden=true;','return update;'),
    {document,window,Date:class extends Date{static now(){return time}}})
  return {window,root,node,update,result,row:i=>rows[i],advance:()=>{time+=3600000}}
}
function bridge(label){
 const cfg={title:'Activity',source:label,roles:['conductor','design','dev'],minutes:[0,15,30],interval:2,hours:12}
 const files=new Map()
 function add(role,time,to,completed='Checked'){
   const at='2026-12-16T'+time.slice(0,2)+':'+time.slice(2,4)+':'+time.slice(4)+'Z'
   files.set('crm/activity/'+role+'/20261216T'+time+'Z.json',JSON.stringify({
     schema:'crm.activity/1',role,at,to,task:'t-0004',completed,remaining:'',next:'Review',evidence:''}))
 }
 add('conductor','024104','design')
 add('dev','014351','design')
 add('design','014354','dev')
 add('design','014538','dev','')
 const fs={cfg,add,fail:true,delay:0,reverse:false,calls:0,
   async list(){const paths=Array.from(files.keys(),path=>({path}));return fs.reverse?paths.reverse():paths},
   async readText(path){
     if(path.endsWith('view.json')){fs.calls++;return JSON.stringify(cfg)}
     if(path.includes('024104')){
       if(fs.fail)throw Error('unreadable')
       if(fs.delay)await wait(fs.delay)
     }
     return files.get(path)
   }}
 return fs
}
const {window,root,node,update,result,row,advance}=harness(js)
const fs=window.sg.vfs=bridge('Synthetic A')
await update()
assert.match(row(2).body,/conductor · unreadable.*design · no report.*dev · no report.*Next · unknown/)
assert.match(row(0).body,/design · upcoming.*dev · upcoming/)
assert.match(row(3).body,/No change reported/)
assert.match(row(5).body,/Pause/)
row(2).open=true
node('sync').focus()
fs.fail=false;fs.reverse=true;fs.delay=120
const retry=update()
assert.equal(node('sync').disabled,false)
assert.equal(node('sync').attrs.get('aria-disabled'),'true')
await update()
await retry
assert.equal(fs.calls,2)
assert.equal(root.activeElement,node('sync'))
assert.equal(row(2).open,true)
assert.equal(node('sync').attrs.has('aria-disabled'),false)
assert.equal(result.attrs.has('aria-busy'),false)
assert.equal(row(2).body.match(/<article>/g)?.length,1)
assert.match(row(2).body,/conductor · 1 report.*Next · design/)
assert(!result.innerHTML.includes('unreadable'))
const restored=result.innerHTML
fs.reverse=false
await update()
assert.equal(result.innerHTML,restored)
console.log('PASS 120 ms retry, reversed input, duplicate suppression, one recovered report, no change, pause and upcoming')
const move=update()
await wait(15)
row(2).open=false
node('role').focus()
await move
assert(!row(2).open)
assert.equal(root.activeElement,node('role'))
row(2).open=true
const rollover=update()
await wait(15)
row(2).summary.focus()
advance()
await rollover
assert.equal(root.activeElement,row(3).summary)
assert(row(3).open && !row(2).open)
console.log('PASS close and move during retry, summary follows absolute hour across rollover')
const older=update()
await wait(15)
const next=window.sg.vfs=bridge('Synthetic B')
await update()
await older
assert.match(node('info').textContent,/Synthetic B/)
assert(!row(3).open)
assert.match(row(3).body,/unreadable/)
row(3).open=true
next.cfg.source='Synthetic C'
next.fail=false
next.add('design','024104','dev')
await update()
assert(!row(3).open)
assert.match(row(3).body,/conductor → Next · design \/ design → Next · dev/)
const tied=result.innerHTML
next.reverse=true
await update()
assert.equal(result.innerHTML,tied)
next.delay=120
const silent=update()
await wait(15)
window.sg.vfs=bridge('Synthetic D')
await silent
assert.equal(result.innerHTML,'')
assert.match(node('info').textContent,/Source changed/)
console.log('PASS late result ignored, source reset, timestamp tie, silent bridge replacement')

// Design 012. Fail Dev only, then complete the two reads in either order.
// Inspect the partial view after the faster read, before the slower one.
async function combined(first,leave){
  const ui=harness(js)
  const order=[],files=new Map()
  const roles=['conductor','design','dev']
  const config={title:'Team activity',source:'Synthetic replay',roles,minutes:[0,15,30],interval:2,hours:12}
  const pairs=[['design','dev'],['dev','conductor']]
  for(const [role,to] of pairs){
    files.set('crm/activity/'+role+'/20261216T024104Z.json',JSON.stringify({
      schema:'crm.activity/1',role,to,at:'2026-12-16T02:41:04Z',task:'example',
      completed:role==='design'?'Checked the layout':'Prepared the copy',
      next:role==='design'?'Verify the copy':'Check the layout',remaining:'',evidence:''}))
  }
  let recover=false,calls=0
  const fast=Promise.withResolvers()
  ui.window.sg.vfs={
    list:async()=>[...files.keys()].map(path=>({path})),
    async readText(path){
      if(path.endsWith('view.json')){calls++;return JSON.stringify(config)}
      const role=path.split('/')[2]
      if(!recover&&role==='dev')throw Error('Synthetic failure')
      if(recover){
        await wait(role===first?30:120)
        order.push(role)
        if(role===first)fast.resolve()
      }
      return files.get(path)
    }
  }
  const hour=()=>ui.row(2)
  const count=()=>hour().body.match(/<article>/g)?.length||0
  const cards=()=>Array.from(hour().body.matchAll(/<strong>(\w+) · example<\/strong>.*?<b>Next · (\w+)<\/b>/g),m=>m.slice(1))
  await ui.update()
  hour().open=true
  assert.equal(count(),1)
  assert.deepEqual(cards(),pairs.slice(0,1))
  assert.match(hour().body,/conductor · no report.*dev · unreadable.*design → Next · dev/)
  assert.match(hour().body,/class="open read-failure">dev · Unreadable/)
  assert.match(ui.node('info').textContent,/Incomplete/)
  const partial=hour().body
  ui.node('sync').focus()
  recover=true
  const retrying=ui.update()
  await ui.update()
  if(leave)ui.node('role').focus()
  await Promise.race([fast.promise,retrying])
  assert.deepEqual(order,[first])
  assert.equal(hour().body,partial)
  assert(hour().open)
  assert.equal(ui.node('result').attrs.get('aria-busy'),'true')
  await retrying
  assert.equal(calls,2)
  assert.equal(order.length,2)
  assert.equal(count(),2)
  assert.deepEqual(cards(),pairs)
  assert.equal(ui.root.activeElement,ui.node(leave?'role':'sync'))
  assert(hour().open)
  assert(!hour().body.includes('read-failure'))
  assert(!ui.node('info').textContent.includes('Incomplete'))
  assert.match(hour().body,/design → Next · dev \/ dev → Next · conductor/)
  for(const [role] of pairs)assert(hour().body.includes('Synthetic replay · crm/activity/'+role+'/20261216T024104Z.json'))
  console.log('PASS',first,'first, focus on',leave?'role':'refresh','one readable → two paired cards')
  return ui.result.innerHTML
}
const results=[]
for(const first of ['design','dev'])for(const leave of [false,true])results.push(await combined(first,leave))
assert.equal(new Set(results).size,1)
console.log('PASS identical final markup across all four cases')

// Optional portable replay. The reader gets a local read-only fixture and
// clock in its own scope. Never replace or attach a live window.sg bridge.
function replaySource(select){
  const config={title:'Team activity',source:'Synthetic replay',roles:['conductor','design','dev'],minutes:[0,15,30],interval:2,hours:12}
  const reports=['design','dev'].map((role,i)=>({
    schema:'crm.activity/1',role,to:i?'conductor':'dev',at:'2026-12-16T02:41:04Z',task:'example',
    completed:i?'Prepared the copy':'Checked the layout',remaining:'',next:i?'Check the layout':'Verify the copy',evidence:''}))
  const paths=reports.map(x=>'crm/activity/'+x.role+'/20261216T024104Z.json')
  let choice
  return {
    list:async()=>paths.map(path=>({path})),
    async readText(path){
      if(path==='crm/activity/view.json'){choice=select.value;return JSON.stringify(config)}
      const item=reports[paths.indexOf(path)]
      if(!item || (choice==='partial'&&item.role==='dev'))throw Error('Synthetic read failure')
      if(choice!=='partial')await new Promise(resolve=>setTimeout(resolve,item.role===choice?100:800))
      return JSON.stringify(item)
    }
  }
}
if(process.argv[2]==='--demo'){
  const demo=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>CRM · Recover two handovers</title>
<style>body{background:#f5f7f4;color:#18332c;font:16px/1.5 system-ui;margin:auto;max-width:1050px}
header{padding:20px 4%;background:white;border-bottom:1px solid #ccd9d1}h1{margin:0;font-size:24px}
select{padding:10px;font:inherit;max-width:100%;border:1px solid #81998a;border-radius:8px;background:#fff;color:inherit}
select:focus-visible{outline:3px solid #c26e16}</style>
<header><h1>Recover two handovers</h1>
<p>Offline example · 16 December 2026 at 04:10 London</p>
<p>Open Team activity and expand 02:00. Choose a recovery order here, then use Refresh in Team activity. During the delay, the Design handover should stay visible. After recovery, expect Design then Dev in either order of arrival.</p>
<label>Next refresh <select id="scenario"><option value="partial">Dev unreadable</option><option value="dev">Recover · Dev first</option><option value="design">Recover · Design first</option></select></label>
</header><div id="crm-hourly"></div>
<script>
(function localReplay(RealDate){
 const Date=class extends RealDate{static now(){return RealDate.parse('2026-12-16T04:10Z')}}
 const window={sg:{vfs:(${replaySource.toString()})(document.getElementById('scenario'))}};
 ${js}
})(Date);
</script></html>`
  const destination=mkdtempSync('demo-')+'/activity.html'
  writeFileSync(destination,demo,{flag:'wx'})
  console.log(destination,hash(demo))
  process.exit(0)
}

// Only replace the reviewed script. Never evaluate the surrounding CRM app.
function copy(path,prefix){
  const input=read(path)
  assert(hash(input).startsWith(prefix),'Review changed index before applying the reader')
  const matches=[...input.matchAll(/<script>([\s\S]*?)<\/script>/g)].filter(m=>
    hash(m[1])==='3ac9db92f06045b972d12bfc4e2e151c71163775c11b666a3237bfb2045627f7')
  assert.equal(matches.length,1,'Expected one reviewed activity reader')
  return input.replace(matches[0][0],()=>'<script>\n'+js+'</script>')
}
const [team,design,building]=process.argv.slice(2)
if(team||design){
  assert(team&&design,'Pass both a Team index and the Design combined.py fixture')
  const outputs={'team.html':copy(team,'109f32fc6d178a0572fd8bea668d48134579dfe9cd37a1c70dc5bdf47de1297f')}
  if(building)outputs['building.html']=copy(building,'c1581f736210cbf9')
  let browser=read(design)
  assert.equal(hash(browser),'f0455d004f6a56c916a7853f3c9a123d2ac564117a64cf6e4c93c630826a6658')
  if(!building)browser=browser.replace("['team','building']","['team']").replace('team.html and building.html','team.html')
  browser=browser.replace("                if w==390 and app=='team'",`                assert 'dev · unreadable' in before and 'design → Next · dev' in before
                assert row.locator('.read-failure').count()==1
                if w==390 and app=='team'`)
    .replace("                snapshots.append((summary,cards))",`                assert focus=='sync' and opened
                assert cards==[['design','dev'],['dev','conductor']]
                assert 'design → Next · dev / dev → Next · conductor' in summary
                assert row.locator('.read-failure').count()==0
                snapshots.append((summary,cards))`)
    .replace("            print('stable summary", "            assert snapshots[0]==snapshots[1]\n            print('stable summary")
  outputs['combined-check.py']=browser
  const directory=mkdtempSync('combined-')
  for(const [name,data] of Object.entries(outputs)){
    writeFileSync(directory+'/'+name,data,{flag:'wx'})
    console.log(directory+'/'+name,hash(data))
  }
}
