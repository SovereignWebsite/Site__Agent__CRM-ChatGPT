import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
for(const variant of ['original','labels'])
for(const exit of ['escape','close'])
for(const action of ['last','fail'])
for(const refresh of [false,true]){
  const html=readFileSync(variant+'.html','utf8')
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
  for(const title of ['First','Second','Third']){
    get('ask-q').value=title
    document.querySelector('.ask-form').dispatchEvent(new CustomEvent('submit',{cancelable:true}))
    await tick()
  }
  const cards=[...document.querySelectorAll('.ask-proposal')]
  assert.equal(cards.length,3)
  for(const card of cards){
    const button=card.querySelector('.ask-confirm')
    button.focus()
    button.click()
    await tick()
    assert.equal(active,card.querySelector('.ask-result'))
  }
  const key=key=>{
    const e=new CustomEvent('keydown',{bubbles:true,cancelable:true})
    e.key=key
    active.dispatchEvent(e)
  }
  assert.match(get('reply-count').textContent,/3$/)
  key('F8')
  await tick()
  key('F7')
  await tick()
  assert.match(get('reply-count').textContent,/1$/)
  const second=cards[1].querySelector('.ask-copy').textContent
  assert.match(second,/org-task0002.json/)
  assert.equal(JSON.parse(second.slice(second.indexOf('\n'))).next_step,'Send agenda')
  if(exit==='escape')key('Escape')
  else{
    const close=document.querySelector('.ask-head button')
    close.focus()
    close.click()
  }
  assert.equal(active,get('ask-toggle'))
  if(refresh){document.querySelector('.task-panel button').click();await tick()}
  get(action).focus()
  get(action).click()
  await tick()
  assert.match(get('reply-count').textContent,/0$/)
  assert.equal(active,get(action))
  await open()
  assert.equal(active,get('ask-q'))
  assert.equal(get('ask-copy-notice').hidden,refresh)
  const main=get('ask-review-copy')
  const other=document.querySelector('.review-other')
  assert.equal(main.hidden,refresh)
  assert.equal(cards[2].querySelector('.ask-copy'),null)
  if(refresh){
    assert.equal(other,null)
    assert.equal(document.querySelectorAll('.ask-copy').length,0)
  }else{
    assert.match(cards[2].textContent,/dismissed/)
    main.click()
    assert.equal(active,cards[1].querySelector('.ask-copy'))
    assert.equal(active.textContent,second)
    if(variant==='labels'){
      assert.match(main.textContent,/Send agenda/)
      assert.match(other.textContent,/Check availability/)
      other.click()
      assert.equal(active,cards[0].querySelector('.ask-copy'))
    }else assert.equal(other,null)
  }
  console.log(variant,exit,action,refresh?'expired':'ready','PASS')
}
