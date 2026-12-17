// Test the embedded reader and recovery UI together, without network or storage.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {inventorySnapshot} from './inventory.mjs'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const html=readFileSync('review.html','utf8')
const script=html.split('<script>')[1].split('</script>')[0]
assert.ok(script.includes(inventorySnapshot.toString()))
const original=JSON.parse(html.split('id="example">')[1].split('</script>')[0])
const faults=['head','page','skipped','duplicate','short','wrong task','mixed','moved','switched','missing','offline','null']
function source(dataset,mode){
  const {files,links}=structuredClone(original)
  if(mode==='single'||mode==='empty'){
    while(links.length>(mode==='empty'?0:1)){
      const link=links.shift()
      delete files[link.draft]
      delete files['crm/tasks/'+link.task+'.json']
    }
  }
  const paths=Object.keys(files)
  const stamp={dataset,revision:'r17'}
  const total=paths.length
  let heads=0
  return {
    head:async()=>({...stamp,links,pages:Math.ceil(total/2),total,
      revision:mode==='head'?undefined:mode==='moved' && heads++%2===1?'r18':'r17'}),
    page:async(scope,index)=>{
      assert.deepEqual({...scope},stamp)
      const page={...stamp,index,paths:paths.slice(index*2,index*2+2)}
      if(index===1){
        if(mode==='page')return undefined
        if(mode==='skipped')page.index++
        if(mode==='duplicate')page.paths[0]=paths[0]
        if(mode==='short')page.paths.pop()
        if(mode==='switched')page.dataset='Other'
      }
      return page
    },
    read:async(scope,path)=>{
      assert.deepEqual({...scope},stamp)
      const reply={...stamp,path,value:files[path]}
      if(path===paths[1] && mode==='wrong task')reply.revision='r18'
      if(path===paths.at(-1)){
        if(mode==='mixed')reply.revision='r18'
        if(mode==='missing')reply.path=paths[0]
        if(mode==='null')reply.value=null
        if(mode==='offline')throw Error('unavailable')
      }
      return reply
    },
    snapshot:async()=>{throw Error('Unexpected fallback')}
  }
}
async function launch(parent){
  const {document,HTMLElement}=parseHTML(html)
  let focus
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  Object.defineProperty(document,'activeElement',{get:()=>focus,configurable:true})
  const context={document,structuredClone,scrollY:0,scrollTo:()=>{},window:{syntheticParent:parent}}
  runInNewContext(script,context)
  await tick()
  const main=document.querySelector('main')
  const find=label=>[...document.querySelectorAll('button')].find(b=>b.textContent===label)
  async function click(...labels){
    for(const label of labels){
      const button=find(label)
      assert.ok(button,label+' in '+main.textContent)
      button.focus()
      button.click()
      await tick()
    }
  }
  function blocked(){
    assert.equal(main.querySelector('.paper,[id^="open-t-"]'),null)
    assert.doesNotMatch(main.textContent,/open task/)
    assert.match(document.querySelector('#notice').textContent,/unavailable/i)
    assert.ok(find('Refresh tasks'))
    assert.equal(focus,find('Refresh tasks'))
  }
  return {main,click,blocked,find,focus:()=>focus,pick:i=>document.querySelector('select').selectedIndex=i}
}
let checks=0
for(const dataset of ['Orchard','Meadow']){
  for(const fault of faults){
    for(const phase of ['startup','Today','Board','Organisation']){
      const parent=source(dataset,phase==='startup'?fault:'stable')
      const {click,blocked,main,focus,find}=await launch(parent)
      if(phase!=='startup'){
        await click(phase,'Open t-0043','Inspect draft','Mark as read')
        Object.assign(parent,source(dataset,fault))
        await click('Mark as unread')
        assert.match(main.textContent,/Draft hidden/)
        assert.equal(main.querySelector('.paper'),null)
        await click('Refresh tasks')
      }
      blocked()
      Object.assign(parent,source(dataset,'stable'))
      await click('Refresh tasks')
      assert.match(main.textContent,/2 open tasks/)
      assert.equal(main.querySelector('.paper'),null)
      if(phase!=='startup')assert.equal(focus().id,'open-t-0043')
      assert.deepEqual([...main.querySelectorAll('i')].map(i=>i.textContent),['Unread',phase==='startup'?'Unread':'Read'])
      await click('Open t-0043','Inspect draft')
      assert.equal(main.querySelector('.paper').textContent,original.files[original.links[1].draft])
      assert.ok(find(phase==='startup'?'Mark as read':'Mark as unread'))
      checks++
    }
  }
  for(const mode of ['empty','single']){
    const {main,click,find}=await launch(source(dataset,mode))
    if(mode==='empty'){
      assert.match(main.textContent,/0 open tasks/)
      assert.ok(find('Refresh tasks'))
    }else{
      assert.equal(main.querySelector('span').textContent,'1 open task')
      assert.ok(!find('Open t-0042'))
      await click('1 person')
      assert.equal(main.querySelector('article p').textContent,'1 open task')
      await click('Today','Open t-0043','Inspect draft')
      assert.match(main.querySelector('.paper').textContent,/walkthrough/)
    }
    checks++
  }
}
console.log(checks,'paged cases passed, including four confirmed controls')
for(const index of [8,9,10]){
  const {click,pick,blocked,main}=await launch()
  pick(index)
  await click('Restart preview')
  blocked()
  pick(0)
  await click('Refresh tasks')
  assert.match(main.textContent,/2 open tasks/)
}
console.log('Three standalone restart and retry cases passed. Focus simulated.')
