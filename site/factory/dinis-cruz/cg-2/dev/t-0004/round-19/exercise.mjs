// Generate offline copies for independent keyboard checks. Never install as a vault viewer.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {delayCopy,study} from './study.mjs'
const html=readFileSync('combined/out/crm-ui/index.html','utf8')
if(!createHash('sha256').update(html).digest('hex').startsWith('d349bab9f30e7af4'))
  throw Error('Review the combined viewer revision')
function fixture(){
  const files={'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true,
    owner:'Dev',name:'Sample',confidential:false})}
  let calls=0,pending
  const note=document.getElementById('response-state')
  const release=document.getElementById('release')
  const reject=document.getElementById('reject')
  window.sg={app:{writable:false},vfs:{
    list:async()=>Object.keys(files).map(path=>({path})),readText:async path=>files[path]
  },llm:{models:async()=>[],available:async()=>({ok:true}),chat:async()=>{
    const reply=++calls%2?{tool:'draft_board_item',args:{title:'Sample '+((calls+1)/2),owner:'Dev'},why:'Test'}:{answer:'Finished'}
    return {content:JSON.stringify(reply)}
  }}}
  window.delayed=value=>{
    if(pending)return value
    note.textContent='A reply is waiting. Press Escape to leave Ask.'
    return new Promise((resolve,fail)=>{pending={value,resolve,fail}})
  }
  function finish(error){
    if(!pending){note.textContent='No reply is waiting.';return}
    const p=pending
    pending=null
    if(error)p.fail(Error('Sample error'))
    else p.resolve(p.value)
    note.textContent='Reply released. Open Ask to inspect the result.'
  }
  release.onclick=()=>finish(false)
  reject.onclick=()=>finish(true)
}
for(const modified of [false,true]){
  const label=modified?'study':'baseline'
  const controls=`<section style="padding:1rem;border-bottom:2px solid currentColor" aria-label="Offline exercise">
<strong>Offline · ${label} · Synthetic tasks only</strong>
<p>Open Ask, enable tools, enter a question and choose Confirm. Press Escape before releasing the reply.</p>
<button id="release">Release copy</button> <button id="reject">Release error</button>
<p id="response-state" role="status">No reply is waiting.</p></section>`
  const safe=html.replace('<head>',`<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`)
  const code=delayCopy(modified?study(safe):safe)
  const page=code.replace('<body>',()=>'<body>'+controls).replace('\n<script>\n',()=> '\n<script>\n('+fixture.toString()+')();\n')
  if(!page.includes(controls)||!page.includes(fixture.toString()))throw Error('Check viewer structure')
  writeFileSync(label+'.html',page,{flag:'wx'})
}
