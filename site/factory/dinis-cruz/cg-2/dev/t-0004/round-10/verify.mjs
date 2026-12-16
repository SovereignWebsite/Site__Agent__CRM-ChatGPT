// Node 24. Supply linkedom/worker or point DOM_MODULE at a local worker build.
// node verify.mjs review.html design.html
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
assert.ok(process.argv[2],'Supply a review HTML path')
for(const file of process.argv.slice(2)){
  const html=readFileSync(file,'utf8')
  const script=html.split('<script>')[1].split('</script>')[0]
  const baseline=createHash('sha256').update(html).digest('hex')===
    '73d2b808034c408b4ce8db7af60cfeede43293784d03939ce4d59b5581ef6c21'
  let count=0, inherited=0
  for(const view of ['Today','Board','Organisation'])
  for(const id of ['t-0042','t-0043'])
  for(const phase of ['inspect','mark','unmark'])
  for(const change of ['stable','dataset','revision','offline','late','owner','body','editedRevision','duplicate','missing']){
    const {document,HTMLElement}=parseHTML(html)
    const source=JSON.parse(document.querySelector('#example').textContent)
    const link=source.links.find(x=>x.task===id)
    const path='crm/tasks/'+id+'.json'
    let focus,calls=0,offline=false,late=false,release
    HTMLElement.prototype.focus=function(){focus=this}
    HTMLElement.prototype.scrollIntoView=function(){}
    Object.defineProperty(document,'activeElement',{get:()=>focus,configurable:true})
    const context={document,structuredClone,scrollY:0,scrollTo:(_,y)=>context.scrollY=y,
      window:{syntheticParent:{snapshot:async()=>{
        calls++
        if(offline)throw Error('Offline')
        if(late)await new Promise(r=>release=r)
        // Deliberately return a shared object to exercise selection isolation.
        return source
      }}}}
    runInNewContext(script,context)
    await tick()
    const main=document.querySelector('main')
    const marks=()=>runInNewContext('read.size',context)
    function verifyList(expected){
      const statuses=['Unread','Unread']
      statuses[id==='t-0042'?0:1]=expected
      assert.deepEqual([...main.querySelectorAll('i')].map(x=>x.textContent),statuses)
      assert.match(main.textContent,/2 open tasks/)
    }
    async function click(label){
      const b=[...document.querySelectorAll('button')].find(x=>x.textContent===label)
      assert.ok(b,label+' in '+main.textContent)
      b.focus()
      b.click()
      await tick()
      return b
    }
    await click(view)
    context.scrollY=204
    const origin=await click('Open '+id)
    context.scrollY=49
    let inspect
    if(phase!=='inspect')inspect=await click('Inspect draft')
    if(phase==='unmark')await click('Mark as read')
    const before=marks(), requests=calls, saved=structuredClone(source)
    switch(change){
      case 'dataset':source.dataset='Harbour';break
      case 'revision':link.revision='r5';break
      case 'offline':offline=true;break
      case 'late':late=true;break
      case 'owner':source.files[path].owner='Other';break
      case 'editedRevision':link.revision='r5';source.files[link.draft]='Edited';break
      case 'body':source.files[link.draft]='Replaced';break
      case 'duplicate':source.links.push({...link});break
      case 'missing':delete source.files[path];break
    }
    const pristine=JSON.stringify(source)
    const action=await click({inspect:'Inspect draft',mark:'Mark as read',unmark:'Mark as unread'}[phase])
    assert.equal(calls,requests+1)
    assert.equal(JSON.stringify(source),pristine)
    if(change==='late'){
      const paper=main.querySelector('.paper')
      assert.ok(!paper||paper.hidden)
      await click('← Back')
      const previous=main.innerHTML
      release()
      await tick()
      assert.equal(main.innerHTML,previous)
      assert.equal(marks(),before)
    }else if(change==='stable'){
      assert.equal(main.querySelector('.paper').textContent,source.files[link.draft])
      await click('← Back')
      assert.equal(focus,inspect||action)
      assert.equal(context.scrollY,49)
      await click('← Back')
      assert.equal(focus,origin)
      assert.equal(context.scrollY,204)
      const expected=['Unread','Unread']
      if(phase==='mark')expected[id==='t-0042'?0:1]='Read'
      assert.deepEqual([...main.querySelectorAll('i')].map(x=>x.textContent),expected)
      assert.match(main.textContent,/2 open tasks/)
    }else{
      assert.match(main.textContent,/Draft hidden/)
      assert.equal(main.querySelector('.paper'),null)
      assert.equal(marks(),before)
      if(offline){
        await click('Refresh tasks')
        assert.match(document.querySelector('#notice').textContent,/unavailable/)
        offline=false
      }
      if(change==='duplicate')Object.assign(source,saved)
      await click('Refresh tasks')
      assert.equal(marks(),before)
      assert.equal(main.querySelector('.paper'),null)
      if(change==='missing'){
        assert.equal(document.getElementById('open-'+id),null)
      }else{
        assert.equal(focus.id,'open-'+id)
        const edited=change==='body'
        const bug=baseline && edited && phase==='unmark'
        if(bug)inherited++
        const same=change==='offline'||change==='owner'||change==='duplicate'
        const wasRead=phase==='unmark' && (same||bug)
        verifyList(wasRead?'Read':'Unread')
        if(!baseline){
          assert.equal(focus.getAttribute('aria-describedby'),'status-'+id)
          if(edited)assert.ok(document.getElementById('notice').textContent.includes('Text changed under '+link.revision))
        }
        await click('Open '+id)
        await click('Inspect draft')
        assert.equal(main.querySelector('.paper').textContent,source.files[link.draft])
        await click(wasRead?'Mark as unread':'Mark as read')
        await click('← Back')
        await click('← Back')
        verifyList(wasRead?'Unread':'Read')
      }
    }
    count++
  }
  assert.equal(inherited,baseline?6:0)
  console.log(file,count,'cases,',inherited,'inherited marks. DOM focus and scroll simulated.')
}

// Standalone picker. Keep a previously read sibling read, including after a
// second edit that restores the original text under the same revision.
for(const file of process.argv.slice(2)){
  const html=readFileSync(file,'utf8')
  const {document,HTMLElement}=parseHTML(html)
  const picker=document.querySelector('select')
  if(picker.querySelectorAll('option').length<5)continue
  let focus
  HTMLElement.prototype.focus=function(){focus=this}
  HTMLElement.prototype.scrollIntoView=function(){}
  Object.defineProperty(document,'activeElement',{get:()=>focus,configurable:true})
  const context={document,structuredClone,scrollY:0,scrollTo:()=>{},window:{}}
  runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
  await tick()
  async function click(label){
    const button=[...document.querySelectorAll('button')].find(x=>x.textContent===label)
    assert.ok(button,label)
    button.focus()
    button.click()
    await tick()
  }
  async function inspect(id){
    await click('Open '+id)
    await click('Inspect draft')
    assert.ok(document.querySelector('.paper'))
  }
  await inspect('t-0042')
  await click('Mark as read')
  await click('← Back')
  await click('← Back')
  await inspect('t-0043')
  for(const index of [4,0]){
    await click('Mark as read')
    picker.selectedIndex=index
    await click('Mark as unread')
    assert.equal(document.querySelector('.paper'),null)
    assert.equal(runInNewContext('read.size',context),2)
    await click('Refresh tasks')
    assert.equal(focus.id,'open-t-0043')
    assert.match(document.getElementById('notice').textContent,/Text changed under r4/)
    assert.deepEqual([...document.querySelectorAll('i')].map(x=>x.textContent),['Read','Unread'])
    await inspect('t-0043')
    assert.equal(document.querySelector('.paper').textContent.includes('Friday'),index===4)
  }
  console.log(file,'standalone edit, restore and read sibling passed')
}
