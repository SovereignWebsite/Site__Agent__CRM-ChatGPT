import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
for(const variant of ['original','fitted'])
for(const exit of ['escape','close'])
for(const action of ['last','fail'])
for(const refresh of [false,true]){
  const html=readFileSync(variant+'.html','utf8')
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  // Explicit geometry stub for the two branches. See short.mjs for Pango.
  Object.defineProperty(HTMLElement.prototype,'offsetHeight',{configurable:true,get(){
    return this.textContent.includes('W'.repeat(720))?800:100
  }})
  Object.defineProperty(document.getElementById('ask'),'clientHeight',{get:()=>480})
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
  for(const title of ['First','Second','Third','Fourth']){
    get('ask-q').value=title
    document.querySelector('.ask-form').dispatchEvent(new CustomEvent('submit',{cancelable:true}))
    await tick()
  }
  const cards=[...document.querySelectorAll('.ask-proposal')]
  assert.equal(cards.length,4)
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
  assert.match(get('reply-count').textContent,/4$/)
  key('F8')
  await tick()
  assert.match(get('reply-count').textContent,/1$/)
  const second=cards[1].querySelector('.ask-copy').textContent
  assert.match(second,/org-task0002.json/)
  assert.match(JSON.parse(second.slice(second.indexOf('\n'))).next_step,/W{720}/)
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
  const choices=document.querySelector('.ask-copy-choices')
  assert.equal(choices.hidden,refresh)
  assert.equal(cards[3].querySelector('.ask-copy'),null)
  if(refresh){
    assert.equal(choices.children.length,0)
    assert.equal(document.querySelectorAll('.ask-copy').length,0)
  }else{
    assert.match(cards[3].textContent,/dismissed/)
    const group=choices.querySelector('details')
    group.open=true
    const earlier=group.querySelector('button')
    assert.match(earlier.textContent,/Draft 1/)
    const toggle=choices.querySelector('.ask-full-steps')
    toggle.click()
    assert.ok(group.open)
    if(variant==='fitted'){
      const detail=get(earlier.getAttribute('aria-describedby'))
      assert.ok(detail.textContent.includes('W'.repeat(720)))
      assert.equal(earlier.offsetHeight,100)
    }else assert.equal(earlier.offsetHeight,800)
    earlier.click()
    assert.equal(active,cards[0].querySelector('.ask-copy'))
    active.nextElementSibling.click()
    assert.equal(active,earlier)
    assert.ok(group.open)
    assert.equal(cards[1].querySelector('.ask-copy').textContent,second)
  }
  console.log(variant,exit,action,refresh?'expired':'ready','PASS')
}
