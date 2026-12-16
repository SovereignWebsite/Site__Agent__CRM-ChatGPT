// t-0004 · 16 Dec 2026 · Design 010 · delayed Team activity refresh
// Copy only. Run round2.mjs on a team copy, then from scratch space run
// node round4.mjs t-0004-XXXXXX/team.html  (Node 24).
// Optionally append the path to design/t-0005/round-4/retry.py. This
// produces retry-team.py in the output folder. Run it there with Python
// Playwright and Chromium. Only Team is covered, not the Building reader.
// The output is a new team.html for the conductor to inspect and Design to
// test at 390 and 1366 px. No deployment, live reads or vault writes.
// For the separate source-switch preview see round-3/README.md in this folder.
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {setTimeout as wait} from 'node:timers/promises'

const sha=s=>createHash('sha256').update(s).digest('hex')
const original=readFileSync(process.argv[2],'utf8')
assert.equal(sha(original),'ae7e931d49268158a46dbea2f00e5b479152fb8ef8bd8c21aecc1be0e96f3125','Review changed round-2 input first')
const begin=original.indexOf('<script>')+8,end=original.indexOf('</script>',begin)
let js=original.slice(begin,end)
function edit(before,after){
  assert.equal(js.split(before).length,2,'Expected one match for '+before)
  js=js.replace(before,()=>after)
}

// State is local to this reader. Use the bridge object and configured source
// together for presentation continuity. This is not authorization or proof
// of dataset identity. A host must rebind the bridge when switching vaults.
edit('let rows=[],cfg,issues=0,loaded;',`let rows=[],cfg,issues=0,loaded,reader,request;
function forget(){
 cfg=null;rows=[];reader=null;
 $('result').replaceChildren();
 $('role').innerHTML='<option value="">All roles</option>';
 $('hint').textContent='Activity unavailable';
 $('heading').textContent=$('toggle').textContent='Team activity';
}`)
edit(" const who=$('role').value",` // Sample at render time so actions during a slow read take precedence.
 const rowsByHour=new Map();
 let focusedHour;
 for(const row of $('result').querySelectorAll('details[data-hour]')){
   const at=Number(row.dataset.hour);
   rowsByHour.set(at,row.open);
   if(row.querySelector('summary')===root.activeElement)focusedHour=at;
 }
 const who=$('role').value`)
edit(" out+='<details'+(batch.length&&i<2?' open':'')",` const expanded=rowsByHour.get(t)??(batch.length>0&&i<2);
 out+='<details data-hour="'+t+'"'+(expanded?' open':'')`)
edit(" $('result').innerHTML=out;",` $('result').innerHTML=out;
 if(focusedHour!==undefined){
   const target=$('result').querySelector('details[data-hour="'+focusedHour+'"] summary');
   (target||$('hours')).focus();
 }`)
edit(" $('sync').disabled=true;$('info').textContent='Reading activity…';",` const fs=window.sg?.vfs;
 if(request && request.fs===fs)return;
 const ticket=request={fs};
 if(reader && reader!==fs)forget();
 $('sync').setAttribute('aria-disabled','true');
 $('result').setAttribute('aria-busy','true');
 $('info').textContent='Reading activity…';`)
edit(" const fs=window.sg.vfs, prefix='crm/activity/';"," const prefix='crm/activity/';")
edit(" const old=$('role').value;",` if(request!==ticket || window.sg?.vfs!==fs)return;
 if(cfg && config.source!==cfg.source)forget();
 reader=fs;
 const old=$('role').value;`)
edit(" }catch{cfg=null;$('result').replaceChildren();",` }catch{
 if(request!==ticket || window.sg?.vfs!==fs)return;
 forget();`)
edit(" finally{$('sync').disabled=false}",` finally{
   if(request===ticket){
     request=null;
     $('sync').removeAttribute('aria-disabled');
     $('result').removeAttribute('aria-busy');
     if(window.sg?.vfs!==fs){
       forget();$('info').textContent='Source changed. Refresh to read activity.';
     }
   }
 }`)
edit('button:first-child{',`#sync[aria-disabled=true]{color:#486259;background:#f2f5f4;cursor:progress}
button:first-child{`)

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
// Control: reproduce the original loss of expansion and use of native
// disabled. The mock does not claim to measure native keyboard behavior.
{
 const baseline=harness(original.slice(begin,end))
 const vfs=baseline.window.sg.vfs=bridge('Control')
 await baseline.update()
 baseline.row(2).open=true
 vfs.fail=false;vfs.delay=120
 const reload=baseline.update()
 assert.equal(baseline.node('sync').disabled,true)
 await reload
 assert(!baseline.row(2).open)
 console.log('CONTROL round 2 disables Refresh and closes the 02:00 row')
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
assert.match(row(3).body,/Next · unknown/)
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
const copy=original.slice(0,begin)+js+original.slice(end)
let keyboard
if(process.argv[3]){
 const supplied=readFileSync(process.argv[3],'utf8')
 assert.equal(sha(supplied),'657116b6425d47fbdfd4d26097f29ed4d068bfc7aec275142198d4eda1f6679a','Review changed Design test first')
 keyboard=supplied
   .replace('Run with copies of team.html and building.html.', 'Run beside the generated team.html only.')
   .replace("('team','building')","('team',)")
   .replace("            print(w,'after retry'",`            assert focus()=='sync', 'Refresh lost keyboard focus'
            assert row.evaluate('r=>r.open'), '02:00 lost expansion'
            assert 'Next · design' in row.locator('summary').inner_text()
            assert not root.locator('#sync').get_attribute('aria-disabled')
            print(w,'after retry'`)
   .replace("            print('first Tab'",`            assert rows.nth(0).locator('summary:focus').count()
            print('first Tab'`)
   .replace('both orders, apps and widths','both orders and widths on Team')
}
const directory=mkdtempSync('retry-')
writeFileSync(directory+'/team.html',copy,{flag:'wx'})
console.log('Copy',directory+'/team.html',sha(copy))
if(keyboard)writeFileSync(directory+'/retry-team.py',keyboard,{flag:'wx'})
