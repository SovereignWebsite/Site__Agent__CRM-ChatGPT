import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
for(const label of ['baseline','study'])
for(const action of ['release','reject'])
for(const refresh of [false,true]){
  const html=readFileSync(label+'.html','utf8')
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let active
  Object.defineProperty(document,'activeElement',{get:()=>active})
  HTMLElement.prototype.focus=function(){active=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const window={document,CustomEvent,Node,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console,scrollTo(){},
    addEventListener:(...a)=>document.addEventListener(...a),dispatchEvent:e=>document.dispatchEvent(e)}
  window.window=window
  runInNewContext(document.querySelector('script').textContent,window)
  await tick()
  const get=id=>document.getElementById(id)
  const open=async()=>{get('ask-toggle').click();await tick()}
  await open()
  get('ask-agent').checked=true
  get('ask-q').value='Test'
  document.querySelector('.ask-form').dispatchEvent(new CustomEvent('submit',{cancelable:true}))
  await tick()
  const confirm=document.querySelector('.ask-confirm')
  assert.ok(confirm)
  confirm.focus()
  confirm.click()
  assert.match(get('response-state').textContent,/reply is waiting/)
  assert.equal(active,document.querySelector('.ask-result'))
  const escape=new CustomEvent('keydown',{bubbles:true,cancelable:true})
  escape.key='Escape'
  active.dispatchEvent(escape)
  assert.equal(active,get('ask-toggle'))
  if(refresh){document.querySelector('.task-panel button').click();await tick()}
  get(action).focus()
  get(action).click()
  await tick()
  assert.equal(active,get(action))
  await open()
  const card=document.querySelector('.ask-proposal')
  const expected=label==='baseline'&&!refresh
  assert.equal(!!card.querySelector('.ask-copy'),expected&&action==='release')
  assert.equal(card.textContent.includes('Sample error'),expected&&action==='reject')
  if(refresh)assert.ok(card.querySelector('.ask-earlier'))
  else if(!expected)assert.match(card.textContent,/dismissed/)
  console.log(label,action,refresh?'refresh':'close','PASS')
}
