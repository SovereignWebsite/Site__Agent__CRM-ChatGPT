// t-0004 · Read-only activity reader for disposable CRM copies.
// Keep the bridge stable for a read. A different dataset needs a new bridge.
// Source labels and file paths describe provenance, never write authority.
(function activityReader(){
const host=document.getElementById('crm-hourly'),root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
:host{display:block;background:#f5f7f4;color:#18332c;font:15px/1.45 system-ui,sans-serif}
*{box-sizing:border-box}button,select{background:white;color:#18493d;border:1px solid #aabeb7;border-radius:8px;font:inherit;padding:10px 14px;min-height:44px;cursor:pointer}
button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #c26e16}
#sync[aria-disabled=true]{color:#486259;background:#f2f5f4;cursor:progress}
button:first-child{background:#194f41;color:white;font-weight:650}
.top,.tools,.entrytop{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.top{padding:10px 4%;border-bottom:1px solid #d8e3dd}
small,.light{color:#486259;font-size:13px}.top small{flex:1;min-width:140px}
#panel{padding:12px 4% 24px;border-bottom:2px solid #a1b9ae}
h2,h3,p{margin:0 0 8px}h2{font: bold 28px Georgia}h3{font-size:16px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(255px,100%),1fr));gap:12px;margin:12px 0 20px}
article{padding:14px;background:#fff;border:1px solid #d8e3dd;border-radius:10px;overflow-wrap:anywhere}
.entrytop{justify-content:space-between;margin-bottom:9px}
strong{text-transform:capitalize;color:#174d3e}
.next{background:#e7f3ec;border-radius:7px;padding:8px;margin-top:10px}
.open{color:#803a1f}details{border-top:1px solid #ccd9d1;padding:7px 0}summary{padding:10px 0;cursor:pointer}details article{margin:6px 0}#info{margin:9px 0}small,.read-failure,summary{overflow-wrap:anywhere}
@media(max-width:540px){.top small{font-size:12px}.tools{gap:5px}button,select{padding:8px}article{padding:10px}}
</style>
<div class="top"><button id="toggle" aria-expanded="false" aria-controls="panel">Team activity</button><small id="hint">Hourly reports and handovers</small></div>
<div id="panel" hidden><h2 id="heading">Team activity</h2>
<div class="tools"><select id="role" aria-label="Filter by role"></select><select id="hours" aria-label="Time range"><option value="12">12 hours</option><option value="24">24 hours</option><option value="48">48 hours</option></select><button id="sync">Refresh</button></div>
<div role="status" class="light" id="info"></div><div id="result"></div></div>`;
const $=x=>root.getElementById(x),E=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hour=3600000,clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'});
const fmt=t=>clock.format(t);
let rows=[],cfg,issues=0,loaded,reader,request;
function forget(){
 cfg=null;rows=[];reader=null;
 $('result').replaceChildren();
 $('role').innerHTML='<option value="">All roles</option>';
 $('hint').textContent='Activity unavailable';
 $('heading').textContent=$('toggle').textContent='Team activity';
}
function pathTime(path){
  const [d,t]=path.split('/').pop().slice(0,15).split('T')
  return Date.parse(d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)+'T'+t.slice(0,2)+':'+t.slice(2,4)+':'+t.slice(4)+'Z')
}
function orderReports(rows,roles){
  const rank=new Map(roles.map((role,i)=>[role,i]))
  return [...rows].sort((a,b)=>b.time-a.time ||
    rank.get(a.role)-rank.get(b.role) ||
    (a.path<b.path?-1:a.path>b.path?1:0))
}
function handovers(batch){
  const newest=batch.find(x=>!x.failed)?.time
  const latest=batch.filter(x=>!x.failed && x.time===newest)
  const incomplete=batch.some(x=>x.failed)
  if(!latest.length)return 'Next · unknown'
  if(latest.length===1&&!incomplete)return 'Next · '+(latest[0].to||'Unassigned')
  const pairs=latest.map(x=>x.role+' → Next · '+(x.to||'Unassigned'))
  if(incomplete)pairs.push('Incomplete · Next · unknown')
  return pairs.join(' / ')
}
function summary(roles,batch,scheduled,config,start,observed){
  if(!batch.length&&!scheduled)return 'Pause · no planned start'
  const states=roles.map(role=>{
    const reports=batch.filter(x=>x.role===role)
    const failed=reports.filter(x=>x.failed).length
    const n=reports.length-failed
    const minute=config.minutes[config.roles.indexOf(role)]
    const missing=!scheduled?'no planned start':start+minute*60000>observed?'upcoming':'no report'
    return role+' · '+([n?n+' report'+(n===1?'':'s'):'',failed?'unreadable':''].filter(Boolean).join(', ')||missing)
  })
  return [...states,handovers(batch)].join(' / ')
}
function entry(x){
 if(!x)return '';
 // Failed reads have no report or recipient. Keep them out of the card count.
 const origin=E([cfg.source,x.path].filter(Boolean).join(' · '));
 if(x.failed)return '<p class="open read-failure">'+E(x.role)+' · Unreadable at '+fmt(x.time)+'. Refresh to retry.<br><small>'+origin+'</small></p>';
 return '<article><div class="entrytop"><strong>'+E(x.role)+' · '+E(x.task)+'</strong><small>'+fmt(x.time)+'</small></div><p><b>Completed</b> · '+E(x.completed||'No change reported')+'</p><p class="open"><b>Outstanding</b> · '+E(x.remaining||'None reported')+'</p><div class="next"><b>Next · '+E(x.to||'Unassigned')+'</b> &nbsp;'+E(x.next||'No next step recorded')+'</div><small>'+[origin,E(x.source),E(x.evidence)].filter(Boolean).join(' · ')+'</small></article>'
}
function render(){
 if(!cfg)return;
 // Sample at render time so actions during a slow read take precedence.
 const rowsByHour=new Map();
 let focusedHour;
 for(const row of $('result').querySelectorAll('details[data-hour]')){
   const at=Number(row.dataset.hour);
   rowsByHour.set(at,row.open);
   if(row.querySelector('summary')===root.activeElement)focusedHour=at;
 }
 const who=$('role').value, roles=cfg.roles.filter(r=>!who||r===who),n=Number($('hours').value),end=Math.floor(loaded/hour)*hour;
 const data=rows.filter(x=>roles.includes(x.role)&&x.time>=end-(n-1)*hour&&x.time<=loaded);
 $('info').textContent=cfg.source+' · Read '+fmt(loaded)+' · '+data.filter(x=>!x.failed).length+' reports'+(issues?' · Incomplete: '+issues+' unreadable or invalid reports':'');
 let out='<h3>Latest per role</h3><div class="cards">'+roles.map(r=>entry(data.find(x=>x.role===r))||'<article><strong>'+E(r)+'</strong><p>No report in this window.</p></article>').join('')+'</div><h3>Hour by hour · London</h3><p class="light">Start times are planned. Reports appear in the hour they were recorded. Missing evidence does not prove inactivity.</p>';
 for(let i=0;i<n;i++){
 const t=end-i*hour, batch=data.filter(x=>x.time>=t&&x.time<t+hour);
 const hr=Number(clock.formatToParts(t).find(p=>p.type==='hour').value);
 const starts=hr%cfg.interval===0?roles.map(r=>r+' :'+String(cfg.minutes[cfg.roles.indexOf(r)]).padStart(2,'0')):[];
 const status=summary(roles,batch,starts.length>0,cfg,t,loaded);
 const plan=starts.length?'Planned starts · '+starts.join(' / '):'No scheduled start';
 const expanded=rowsByHour.get(t)??(batch.length>0&&i<2);
 out+='<details data-hour="'+t+'"'+(expanded?' open':'')+'><summary><b>'+fmt(t)+'</b> &nbsp; '+E(status)+'</summary><small>'+E(plan)+'</small>'+batch.map(entry).join('')+'</details>';
 }
 $('result').innerHTML=out;
 if(focusedHour!==undefined){
   const target=$('result').querySelector('details[data-hour="'+focusedHour+'"] summary');
   (target||$('hours')).focus();
 }
}
async function update(){
 const fs=window.sg?.vfs;
 if(request && request.fs===fs)return;
 const ticket=request={fs};
 if(reader && reader!==fs)forget();
 $('sync').setAttribute('aria-disabled','true');
 $('result').setAttribute('aria-busy','true');
 $('info').textContent=issues?'Reading activity… Previous read incomplete.':'Reading activity…';
 try{
 const prefix='crm/activity/';
 const config=JSON.parse(await fs.readText(prefix+'view.json'));
 if(!Array.isArray(config.roles)||!config.roles.length||new Set(config.roles).size!==config.roles.length||!config.roles.every(x=>/^[a-z-]+$/.test(x))||config.roles.length!==config.minutes.length||!(config.interval>0))throw Error();
 let files=new Set(),errors=0;
 const ls=async p=>(await fs.list(p)).map(x=>(x.path||p+x.name).replace(/^\//,''));
 const top=await ls(prefix);
 for(const role of config.roles){
 const dir=prefix+role+'/';let paths=top.filter(x=>x.startsWith(dir)&&x!==dir);
 if(!paths.length&&top.some(x=>x.replace(/\/$/,'')===dir.slice(0,-1)))paths=await ls(dir);
 for(const p of paths)if(p.startsWith(dir)&&/^[\d]{8}T\d{6}Z\.json$/.test(p.slice(dir.length)))files.add(p)
 }
 const found=[],cutoff=Date.now()-49*hour;
 const todo=[...files].filter(p=>{let s=p.split('/').pop();return s.slice(0,8)>=new Date(cutoff).toISOString().slice(0,10).replace(/-/g,'')});
 async function worker(){while(todo.length){let p=todo.pop();try{
 const x=JSON.parse(await fs.readText(p));x.time=Date.parse(x.at);
 if(x.schema!=='crm.activity/1'||x.role!==p.split('/')[2]||!Number.isFinite(x.time)||x.time>Date.now()+60000||!['task','completed','remaining','next','to','evidence'].every(k=>typeof x[k]==='string'))throw Error();
 if(x.time!==pathTime(p))throw Error();
 found.push({...x,path:p,failed:false})}catch{errors++;found.push({path:p,role:p.split('/')[2],time:pathTime(p),failed:true})}}}
 await Promise.all(Array.from({length:4},worker));
 if(request!==ticket || window.sg?.vfs!==fs)return;
 if(cfg && config.source!==cfg.source)forget();
 reader=fs;
 const old=$('role').value;
 if(!cfg&&[12,24,48].includes(config.hours))$('hours').value=config.hours;
 cfg=config;rows=orderReports(found,config.roles);loaded=Date.now();issues=errors;
 $('role').innerHTML='<option value="">All roles</option>'+cfg.roles.map(r=>'<option>'+E(r)+'</option>').join('');
 if(cfg.roles.includes(old))$('role').value=old;
 $('heading').textContent=cfg.title;$('toggle').textContent=cfg.title;
 $('hint').textContent=(rows.some(x=>!x.failed)?'Latest report · '+fmt(rows.find(x=>!x.failed).time):issues?'Reports unavailable':'No recent reports found')+' · '+cfg.source;
 render()
 }catch{
 if(request!==ticket || window.sg?.vfs!==fs)return;
 forget();$('info').textContent=$('hint').textContent='Activity unavailable. Open the synced vault and refresh.'}
 finally{
   if(request===ticket){
     request=null;
     $('sync').removeAttribute('aria-disabled');
     $('result').removeAttribute('aria-busy');
     if(window.sg?.vfs!==fs){
       forget();$('info').textContent='Source changed. Refresh to read activity.';
     }
   }
 }
}
$('toggle').onclick=()=>{let p=$('panel');p.hidden=!p.hidden;$('toggle').setAttribute('aria-expanded',String(!p.hidden));if(!p.hidden&&!cfg)update()};
$('sync').onclick=update;$('role').onchange=$('hours').onchange=render;
if(window.sg?.vfs)update();else host.hidden=true;
})();
