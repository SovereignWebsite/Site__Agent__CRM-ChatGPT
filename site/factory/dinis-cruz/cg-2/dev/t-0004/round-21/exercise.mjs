// Build one local timing exercise using the pinned compatibility copy.
// Run only in a disposable directory. No real host, provider or writable VFS.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {delayCopy,holdReplies} from './replies.mjs'
const html=readFileSync('compat/out/crm-ui/index.html','utf8')
if(!createHash('sha256').update(html).digest('hex').startsWith('8d29052354c2dfaf'))
  throw Error('Recheck the compatibility build')
function fixture(){
  const files={'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,owner:'Dev',
    name:'Offline timing exercise',confidential:false})}
  let calls=0
  const queue=holdReplies()
  const status=document.getElementById('reply-count')
  const steps=['Check availability','Send agenda','Reserve room']
  window.sg={app:{writable:false},vfs:{
    list:async()=>Object.keys(files).map(path=>({path})),readText:async path=>files[path]
  },llm:{models:async()=>[],available:async()=>({ok:true}),chat:async()=>{
    const i=calls++
    const reply=i%2||i>=6?{answer:'Finished'}:{tool:'draft_board_item',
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
    if(['F7','F8'].includes(event.key)&&!event.repeat){
      event.preventDefault()
      release(event.key==='F7'?0:1)
    }
  })
  document.getElementById('last').onclick=()=>release(2)
  document.getElementById('fail').onclick=()=>release(2,true)
}
import {study} from './labels.mjs'
for(const variant of ['original','labels']){
  const controls=`<section style="padding:1rem;border-bottom:2px solid currentColor" aria-label="Offline exercise">
<strong>Offline exercise · ${variant} · No provider calls</strong>
<p>Open Ask and enable tools. Submit three short questions. Confirm each card in order.
Press F8 then F7 to finish the second and first drafts. Close Ask and release the third reply below.
Reopen Ask and find “Send agenda” and “Check availability”. Reload to reset.</p>
<button id="last">Release third reply</button> <button id="fail">Fail third reply</button>
<p id="reply-count" role="status">Pending replies · 0</p></section>`
  const safe=html.replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`)
  const page=delayCopy(variant==='labels'?study(safe):safe).replace('<body>',()=>'<body>'+controls)
    .replace('\n<script>\n',()=> '\n<script>\n'+holdReplies.toString()+'\n('+fixture.toString()+')();\n')
  if(!page.includes(controls)||!page.includes(fixture.toString()))throw Error('Check viewer structure')
  writeFileSync(variant+'.html',page,{flag:'wx'})
}
