// Node 24 and linkedom/worker. DOM focus is simulated.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'
import {compareLinks,LinkConflict,inventorySnapshot} from './inventory.mjs'
const {parseHTML} = await import(process.env.DOM_MODULE||'linkedom/worker')
const tick = () => new Promise(resolve=>setImmediate(resolve))
const actions = ['Inspect draft','Mark as read','Mark as unread']
const faults = {
  missing: (h,i)=>h.links.splice(i,1),
  reassigned: ({links:[a,b]})=>{[a.draft,b.draft]=[b.draft,a.draft]},
  duplicate: (h,i)=>h.links.push({...h.links[i]}),
  reordered: h=>h.links.reverse(),
  stable: ()=>{},
  revision: h=>h.revision='v2',
  draftRevision: (h,i)=>h.links[i].revision+='a',
  person: (h,i)=>h.links[i].person='Different',
  org: (h,i)=>h.links[i].org='Elsewhere',
  actor: (h,i)=>h.links[i].actor='Reviewer',
  sameLengthDuplicate: (h,i)=>h.links[i]={...h.links[1-i]},
  sharedDraft: (h,i)=>h.links[i].draft=h.links[1-i].draft,
  missingTable: h=>delete h.links,
  siblingOnly: (h,i)=>h.links[1-i].revision+='b',
  propertyOrder: h=>h.links=h.links.map(x=>Object.fromEntries(Object.entries(x).reverse()))
}
const ok = new Set(['stable','reordered','propertyOrder'])
async function run(html,old,view,i,action,fault){
  const {document,HTMLElement}=parseHTML(html)
  const fixture=JSON.parse(document.getElementById('example').textContent)
  const paths=Object.keys(fixture.files)
  const link=fixture.links[i]
  const stamp={dataset:fixture.dataset,revision:'v1'}
  let focus,heads=0,mode='stable'
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  Object.defineProperty(document,'activeElement',{get:()=>focus,configurable:true})
  const parent={
    head:async()=>{
      const header={...stamp,links:structuredClone(fixture.links),pages:2,total:paths.length}
      if(++heads%2===0)faults[mode](header,i)
      return header
    },
    page:async(scope,index)=>({...stamp,index,paths:paths.slice(2*index,2*index+2)}),
    read:async(scope,path)=>({...stamp,path,value:fixture.files[path]})
  }
  const context={document,structuredClone,window:{syntheticParent:parent},scrollY:0,scrollTo:()=>{}}
  runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
  await tick()
  const main=document.querySelector('main')
  const button=label=>[...document.querySelectorAll('button')].find(b=>b.textContent===label)
  async function click(...labels){
    for(const label of labels){
      const b=button(label)
      assert.ok(b,label)
      b.focus()
      b.click()
      await tick()
    }
  }
  const launch='Open '+link.task
  await click(view,launch,...actions.slice(0,action))
  mode=fault
  await click(actions[action])
  assert.equal(heads,4+action*2)
  const stale=old && !ok.has(fault) && fault!=='revision'
  const blocked=!ok.has(fault)&&!stale
  const marked=blocked?action===2:action===1
  const expected=['Unread','Unread']
  if(marked)expected[i]='Read'
  const states=()=>[...main.querySelectorAll('i')].map(x=>x.textContent)
  if(blocked){
    assert.match(main.textContent,/Draft hidden/)
    assert.equal(main.querySelector('.paper'),null)
    assert.equal(runInNewContext('read.size',context),Number(marked))
    if(!old){
      const status=document.getElementById('notice')
      assert.equal(status.getAttribute('role'),'status')
      assert.match(status.textContent,/Refresh tasks/)
      assert.equal(focus,button('Refresh tasks'))
    }
    await click('Refresh tasks')
    assert.equal(main.querySelector('.paper'),null)
    assert.doesNotMatch(main.textContent,/open task/)
    assert.equal(focus,button('Refresh tasks'))
    mode='stable'
    await click('Refresh tasks')
    assert.equal(focus.id,'open-'+link.task)
    assert.equal(main.querySelector('.paper'),null)
    assert.deepEqual(states(),expected)
    await click(launch,'Inspect draft')
  }
  assert.equal(main.querySelector('.paper').textContent,fixture.files[link.draft])
  assert.ok(button(marked?'Mark as unread':'Mark as read'))
  await click('← Back','← Back')
  assert.deepEqual(states(),expected)
  return Number(stale)
}
for(const name of process.argv.slice(2).length?process.argv.slice(2):['review.html']){
  const html=readFileSync(name,'utf8')
  const old=createHash('sha256').update(html).digest('hex').startsWith('a77bf203e0587fce')
  if(name==='review.html')assert.ok(html.includes(inventorySnapshot.toString()))
  let n=0,stale=0
  for(const view of old?['Today']:['Today','Board','Organisation'])
  for(const i of [0,1])
  for(const action of [0,1,2])
  for(const fault of Object.keys(faults).slice(0,old?6:undefined)){
    stale+=await run(html,old,view,i,action,fault)
    n++
  }
  assert.equal(stale,old?18:0)
  console.log(name,n,'DOM cases,',stale,'stale results')
}
const sample={task:'t',draft:'d',revision:'v'}
for(const bad of [[sample,sample],[sample,{...sample,task:'u'}],[{...sample,revision:''}],[null]]){
  assert.throws(()=>compareLinks(bad,structuredClone(bad)),LinkConflict)
}
console.log('Four invalid matching tables rejected')

// A provider may return the same mutable header object twice.
const header={dataset:'Sample',revision:'v1',links:[{task:'t',draft:'people/a/drafts/a.md',revision:'r1'}],pages:1,total:2}
let calls=0
await assert.rejects(inventorySnapshot({
  head:async()=>{if(++calls===2)header.links[0].revision='r2';return header},
  page:async()=>({...header,index:0,paths:['crm/tasks/t.json','people/a/drafts/a.md']}),
  read:async(scope,path)=>({...scope,path,value:path.endsWith('.md')?'Example':{schema:'crm.task/1',id:'t'}})
}),LinkConflict)
console.log('Shared header mutation rejected')
