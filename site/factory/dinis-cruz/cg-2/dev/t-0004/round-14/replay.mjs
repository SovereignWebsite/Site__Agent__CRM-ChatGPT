import {study} from './study.mjs'
// Node 24, LinkeDOM worker. Only use trusted pinned copies in this directory.
import {evidenceState} from './adapter.mjs'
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
const fixtures=JSON.parse(pinned('data.json','bd38e6ffcf5357bf')).files
const tasks=Object.fromEntries(Object.entries(fixtures).filter(([p])=>p.startsWith('crm/tasks/')))
async function open(html,initial='normal'){
  const {document,HTMLElement,CustomEvent,Node}=parseHTML(html)
  let focus,mode=initial,response,hold,chatHold
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  const sg={app:{writable:false},vfs:{
    list:async()=>{
      if(mode==='listing')throw Error('offline')
      const paths=mode==='empty'?[]:Object.keys(tasks)
      if(mode==='changed')paths.push('crm/tasks/org-task0001.json')
      return paths.map(path=>({path}))
    },
    readText:async path=>{
      if(mode==='held')await hold
      if(mode==='both'||(mode==='one'&&path.includes('0042')))throw Error('offline')
      if(mode==='noOwner'&&path.includes('0042'))return JSON.stringify({...tasks[path],owner:''})
      if(mode==='bad'&&path.includes('0042'))return '{'
      if(mode==='changed'&&path.includes('org-task'))return JSON.stringify({...tasks['crm/tasks/t-0042.json'],id:'org-task0001',title:'Another task'})
      return JSON.stringify(tasks[path])
    }
  },llm:{
    available:async()=>({ok:true}),models:async()=>[],
    chat:async()=>{if(chatHold)await chatHold;const content=response;response='{"answer":"Finished"}';return {content}}
  }}
  const window={sg,scrollTo(){},addEventListener:(...a)=>document.addEventListener(...a),
    dispatchEvent:e=>document.dispatchEvent(e)}
  const ctx={Node,window,sg,document,CustomEvent,AbortController,TextEncoder,TextDecoder,URL,Intl,
    setTimeout,clearTimeout,structuredClone,console}
  const evaluate=script=>runInNewContext(script,ctx)
  // Execute the viewer including startup. Expose the panel's existing runAgent
  // closure so the test can bypass typing and use a scripted local provider.
  const source=html.split(/^<script>$/m).at(-1).split('</script>')[0]
  const hook='  return { refresh: () => { if (!panel.hidden)'
  assert.ok(source.includes(hook))
  await evaluate(source.replace(hook,'  window.testTurn=runAgent;\n'+hook))
  await tick()
  assert.ok(window.testTurn,document.getElementById('main').textContent.slice(0,160))
  const all=s=>[...document.querySelectorAll(s)]
  const state=()=>({
    listed:evaluate('ALL.filter(f=>f.path.includes("/tasks/")).length'),
    read:evaluate('Object.values(RAWTEXT).filter(Boolean).length'),
    parsed:evaluate('V.tasks.length'),
    status:document.querySelector('#task-status')?.textContent,
    rows:all('.task-list summary').length
  })
  async function refresh(next){
    mode=next
    const button=document.querySelector('.task-panel button')
    if(button)button.click()
    else await evaluate('start()')
    await tick()
    return state()
  }
  async function ask(){
    const before=all('.ask-confirm').length
    response=JSON.stringify({tool:'draft_board_item',args:{title:'Synthetic review',owner:'Dev'},why:'Test'})
    await window.testTurn('Make a synthetic draft')
    const buttons=all('.ask-confirm')
    return buttons.length>before?buttons.at(-1):null
  }
  async function confirm(button){
    const before=all('.ask-copy').length
    button.click()
    await tick()
    return all('.ask-copy').length>before?all('.ask-copy').at(-1).textContent:null
  }
  async function evidence(){
    const paths=Array.from(evaluate('ALL.map(f=>f.path)'))
    return evidenceState(paths,async p=>{
      const raw=evaluate('RAWTEXT')[p]
      return raw==null?null:new TextEncoder().encode(raw)
    })
  }
  return {state,refresh,ask,confirm,all,evidence,
    pauseChat(){let release;chatHold=new Promise(r=>release=r);return release},
    delay(){let release;hold=new Promise(r=>release=r);return release}}
}
const team=pinned('team.html','109f32fc6d178a05')
const candidate=pinned('candidate.html','475ad76b52ce078e')
const guarded=study(candidate)
for(const [name,html] of [['Team',team],['PR14',candidate],['Guard',guarded]]){
  for(const mode of ['one','both','empty','normal','bad','noOwner']){
    if(name==='Team' && mode==='bad'){await assert.rejects(open(html,mode),/Could not read the vault/);console.log('Team malformed JSON stopped startup');continue}
    const app=await open(html,mode)
    const s=app.state()
    const evidence=await app.evidence()
    const proposed=!!await app.ask()
    console.log(name,mode,s.listed,s.read,s.parsed,evidence.state,proposed?'proposal':'blocked')
    const expected=name==='Team' && mode==='one'?1:['one','both','empty','bad'].includes(mode)||mode==='noOwner'&&name==='Guard'?0:2
    assert.equal(s.parsed,expected)
    assert.equal(s.listed,mode==='empty'?0:2)
    assert.equal(s.read,mode==='one'?1:['empty','both'].includes(mode)?0:2)
    assert.equal(evidence.state,mode==='empty'?'absent':['one','both'].includes(mode)?'incomplete':'loaded')
    const unavailable=name!=='Team' && (['one','both','bad'].includes(mode)||mode==='noOwner'&&name==='Guard')
    assert.equal(proposed,!unavailable)
    if(name!=='Team'){
      assert.equal(s.status.includes('unavailable'),unavailable)
      assert.equal(s.rows,unavailable||mode==='empty'?0:2)
    }
    if(mode!=='normal'){
      const recovered=await app.refresh('normal')
      assert.equal(recovered.parsed,2)
      const now=!!await app.ask()
      assert.equal(now,!(name==='PR14' && unavailable))
    }
  }
}
for(const [name,html] of [['PR14',candidate],['Guard',guarded]]){
  const guard=name==='Guard'
  for(const mode of ['one','both','listing','bad','noOwner','held']){
    const app=await open(html)
    const earlier=await app.ask()
    assert.ok(earlier)
    const release=app.delay()
    await app.refresh(mode)
    assert.equal(!!await app.ask(),!guard,mode+' retained tool')
    assert.equal(!!await app.confirm(earlier),!guard,mode+' pending confirmation')
    release()
    await tick()
    const recovered=await app.refresh('normal')
    assert.equal(recovered.rows,2)
    const current=await app.ask()
    assert.ok(current)
    assert.match(await app.confirm(current),/org-task0001/)
    console.log(name,mode,guard?'blocked stale tool and copy':'retained tool and copy','fresh proposal OK')
  }
  const delayed=await open(html)
  const resume=delayed.pauseChat()
  const pending=delayed.ask()
  await tick()
  await delayed.refresh('changed')
  resume()
  assert.equal(!!await pending,!guard)
  console.log(name,'delayed tool request after refresh',guard?'blocked':'proposed')
  const app=await open(html)
  const draft=await app.ask()
  assert.equal((await app.refresh('changed')).rows,3)
  assert.equal(!!await app.confirm(draft),!guard)
  const result=await app.confirm(await app.ask())
  assert.match(result,guard?/org-task0002/:/org-task0001/)
  console.log(name,'after org-task0001 arrived, proposed',result.split('\n')[0])
}
