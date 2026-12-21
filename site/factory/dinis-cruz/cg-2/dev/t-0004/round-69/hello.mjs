// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(r=>setImmediate(r))
function pinned(name,sha){
  const s=readFileSync(name,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(sha),name)
  return s
}
import fixture from './retry-fixture.cjs'
const tasks=fixture()
const pins={
  limited:['1bc0b99bb7b29222','96edb21aabceef36','1d987fdc10f21c34'],
  greeting:['3d2bdde98490d7e8','6f654440de15fd0f','578b82dc9cf9fdba'],
  both:['781409508c461c7e','1d6e1d255b179745','1d987fdc10f21c34'],
}
const build=process.argv[2]||'greeting'
const [page,script,css]=pins[build]
const root=build+'/vov/'
const proposal={tool:'draft_board_item',args:{title:'Synthetic review',owner:'Dev',next_step:'Check date'},why:'Test'}
const summary={tool:'crm_summary',args:{},why:'Summarise'}
const draft='UNSENT test question'
async function open(linked,confidential=false){
  const html=linked?pinned(root+'loader/index.html','0409f435dba4d16d'):pinned(root+'crm-ui/index.html',page)
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode='normal',release
  const pending=new Promise(resolve=>{release=resolve})
  const messages=[],replies=[]
  Object.defineProperty(document,'activeElement',{get:()=>focus?.isConnected&&!focus.disabled?focus:document.body})
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      const paths=['manifest.json',...Object.keys(tasks)]
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(path==='manifest.json')return JSON.stringify({schema:'crm.vault/1',name:'Sample',owner:'Dev',synthetic:true,layout:'board/1',confidential})
      if(mode==='both'||(mode==='one'&&path.includes('0042')))throw Error('offline')
      if(path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      return JSON.stringify(tasks[path])
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async request=>{
      messages.push(structuredClone(request.messages))
      await pending
      return {content:JSON.stringify(replies.shift()||{answer:'Finished'})}
    }
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={Date,Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=script=>runInNewContext(script,ctx)
  // Execute the viewer including startup. Expose the panel's existing runAgent
  // closure so the test can bypass typing and use a scripted local provider.
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  function run(js){
    const hook='  return { refresh: () => { if (!panel.hidden)'
    assert.ok(js.includes(hook))
    return evaluate(js.replace(hook,'  window.testTurn=runAgent;\n'+hook))
  }
  if(linked){
    sg.loadCss=async p=>{assert.equal(p,'subvaults/crm-ui/app.css');pinned(root+'crm-ui/app.css',css)}
    sg.loadJs=async p=>{
      assert.equal(p,'subvaults/crm-ui/app.js')
      await run(pinned(root+'crm-ui/app.js',script))
    }
    evaluate(source)
    await tick()
    assert.equal(window.__crmUiFrom,'subvaults/crm-ui/')
  }else await run(source)
  await tick()
  const one=s=>document.querySelector(s)
  const count=s=>document.querySelectorAll(s).length
  const toggle=one('#ask-toggle')
  toggle.click()
  await tick()
  assert.equal(messages.length,0)
  const hello=one('#ask-hello'),q=one('#ask-q')
  assert.equal(hello.hidden,confidential)
  if(confidential)return
  q.value=draft
  return {one,count,messages,replies,
    async start(...steps){
      replies.push(...steps)
      hello.focus()
      hello.click()
      await tick()
      assert.equal(messages.length,1)
      assert.match(messages[0][0].content,/crm_summary/)
      assert.equal(messages[0][0].content.includes('draft_board_item'),build!=='limited')
      assert.ok(hello.hidden && one('#ask-agent').checked)
      assert.equal(document.activeElement.id,'ask-agent')
      assert.equal(one('.ask-q').textContent,'You chose “Say hello”')
      const e=new CustomEvent('keydown',{bubbles:true,cancelable:true})
      e.key='Escape'
      document.activeElement.dispatchEvent(e)
      assert.ok(one('#ask').hidden)
      assert.equal(document.activeElement.id,'ask-toggle')
    },
    async refresh(next,expected){
      mode=next
      one('.task-panel button').click()
      await tick()
      assert.equal(evaluate('V.tasks.length'),expected)
    },
    async finish(){
      release()
      await tick()
      await tick()
      assert.equal(replies.length,0)
      assert.ok(!JSON.stringify(messages).includes(draft))
      assert.equal(q.value,draft)
      assert.ok(one('#ask').hidden)
      toggle.click()
      await tick()
      assert.equal(q.value,draft)
      assert.ok(hello.hidden)
      return count('.ask-confirm')
    },
    async explicit(id){
      replies.push(proposal)
      await window.testTurn('Make a synthetic draft')
      assert.ok(messages.at(-1)[0].content.includes('draft_board_item'))
      assert.equal(count('.ask-confirm'),1)
      const button=[...document.querySelectorAll('.ask-confirm')].at(-1)
      assert.ok(button)
      button.click()
      await tick()
      assert.ok(one('.ask-copy')?.textContent.includes(id+'.json'))
    }
  }
}
for(const linked of [false,true]){
  await open(linked,true)
  for(const mode of ['summary','volunteer','changed','one','both','recovered']){
    const app=await open(linked)
    await app.start(...(mode==='summary'?[summary]:[summary,proposal]))
    if(mode==='recovered')await app.refresh('one',0)
    if(mode==='recovered'||mode==='changed')await app.refresh('changed',3)
    if(mode==='one'||mode==='both')await app.refresh(mode,0)
    const proposals=await app.finish()
    assert.equal(proposals,Number(mode==='volunteer' && build!=='limited'))
    assert.equal(app.messages.length,mode==='summary'?2:3)
    assert.match(JSON.parse(app.messages[1].at(-1).content).result,/Sample holds made-up data/)
    assert.equal(app.one('.ask-text').textContent,'Finished')
    assert.equal(app.count('.ask-copy'),0)
    if(proposals){
      await app.refresh('changed',3)
      assert.equal(app.count('.ask-confirm:not([disabled])'),0)
    }
    if(mode==='one'||mode==='both')await app.refresh('changed',3)
    await app.explicit(mode==='summary'||(mode==='volunteer'&&!proposals)?'org-task0001':'org-task0002')
    console.log(build,linked?'linked':'direct',mode,'greeting proposals',proposals,'PASS')
  }
}
