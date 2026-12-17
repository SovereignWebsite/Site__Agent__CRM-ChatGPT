// Build one local timing exercise using the pinned compatibility copy.
// Run only in a disposable directory. No real host, provider or writable VFS.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {delayCopy,holdReplies} from './replies.mjs'
const html=readFileSync('compat/out/crm-ui/index.html','utf8')
if(!createHash('sha256').update(html).digest('hex').startsWith('504b1e052165209a'))
  throw Error('Recheck the compatibility build')
function fixture(){
  const files={'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,owner:'Dev',
    name:'Offline timing exercise',confidential:false})}
  let calls=0
  const queue=holdReplies()
  const status=document.getElementById('reply-count')
  const steps=['Monday','Tuesday','Wednesday','Thursday'].map(day=>
    'Before confirming the next date for the pilot, arrange a review on '+day+
    ' with the team and circulate the agreed agenda before the meeting.')
  window.sg={app:{writable:false},vfs:{
    list:async()=>Object.keys(files).map(path=>({path})),readText:async path=>files[path]
  },llm:{models:async()=>[],available:async()=>({ok:true}),chat:async()=>{
    const i=calls++
    const reply=i%2||i>=8?{answer:'Finished'}:{tool:'draft_board_item',
      args:{title:'Choose dates',next_step:steps[i/2],owner:'Dev'},why:'Offline check'}
    return {content:JSON.stringify(reply)}
  }}}
  function count(){status.textContent='Pending replies · '+queue.count()}
  window.delayed=value=>{
    const held=queue.hold(value)
    count()
    return held
  }
  function release(index,fail=false){
    try{queue.release(index,fail);count()}
    catch{status.textContent='No pending reply in that slot.'}
  }
  document.addEventListener('keydown',event=>{
    if(event.key==='F8'&&!event.repeat){
      event.preventDefault()
      release(2); release(1); release(0)
    }
  })
  document.getElementById('last').onclick=()=>release(3)
  document.getElementById('fail').onclick=()=>release(3,true)
}
import {study} from './steps.mjs'
for(const variant of ['original','expanded']){
  const controls=`<section style="padding:1rem;border-bottom:2px solid currentColor" aria-label="Offline exercise">
<strong>Offline exercise · ${variant} · No provider calls</strong>
<p>Open Ask and enable tools. Submit four short questions. Confirm each card in order.
Press F8 to finish drafts 3, 2 and 1. Close Ask and release the fourth reply below.
Reopen Ask and find Monday under Earlier drafts. Compare its next step with Tuesday. Reload to reset.</p>
<button id="last">Release fourth reply</button> <button id="fail">Fail fourth reply</button>
<p id="reply-count" role="status">Pending replies · 0</p></section>`
  const safe=html.replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`)
  const page=delayCopy(variant==='expanded'?study(safe):safe).replace('<body>',()=>'<body>'+controls)
    .replace('\n<script>\n',()=> '\n<script>\n'+holdReplies.toString()+'\n('+fixture.toString()+')();\n')
  if(!page.includes(controls)||!page.includes(fixture.toString()))throw Error('Check viewer structure')
  writeFileSync(variant+'.html',page,{flag:'wx'})
}
