// Node 24 with linkedom/worker, or set DOM_MODULE to a local worker path.
// node verify.mjs baseline.html review.html design.html
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {runInNewContext} from 'node:vm'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const missing='crm/tasks/t-0042.json'
const cases={
  rejected:d=>{throw Error('offline')},
  noFiles:d=>{d.files={}},
  noEvidence:d=>{d.files={};d.links=[]},
  missingTask:d=>{delete d.files[missing]},
  flaggedPartial:d=>{d.complete=false},
  confirmedEmpty:d=>{d.files={};d.links=[];d.complete=true},
  missingPair:d=>{delete d.files[missing];d.links.shift()},
  confirmedClosed:d=>{d.files[missing].stage='done';d.files['crm/tasks/t-0043.json'].stage='parked';d.complete=true},
  contradictory:d=>{d.complete=true;d.files={}},
  unreadable:d=>{d.files[missing]=null}
}
assert.ok(process.argv[2],'Supply a review HTML file')
for(const file of process.argv.slice(2)){
  const html=readFileSync(file,'utf8')
  const sha=createHash('sha256').update(html).digest('hex')
  const baseline=sha==='3237a1027bcc193aeda667638f1ef501a0154a3b0480575ebd2e0236f85aff5a'
  const design=sha==='e4d2e498a8f9f84f3116350a76e6fa68ef0e3c3f3a88099d1d28e3da6bb4b407'
  let count=0,wrongTotals=0
  for(const view of ['Today','Board','Organisation','startup']){
    if(baseline && view==='startup')continue
    for(const [name,mutate] of Object.entries(cases)){
      if(baseline && !Object.keys(cases).slice(0,6).includes(name))continue
      const {document,HTMLElement}=parseHTML(html)
      const original=JSON.parse(document.querySelector('#example').textContent)
      let focus,mode=view==='startup'?mutate:null
      HTMLElement.prototype.focus=function(){focus=this}
      HTMLElement.prototype.scrollIntoView=function(){}
      Object.defineProperty(document,'activeElement',{get:()=>focus,configurable:true})
      const context={document,structuredClone,scrollY:0,scrollTo:()=>{},
        window:{syntheticParent:{snapshot:async()=>{
          const copy=structuredClone(original)
          mode?.(copy)
          return copy
        }}}}
      runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
      await tick()
      const main=document.querySelector('main')
      const button=label=>[...document.querySelectorAll('button')].find(b=>b.textContent===label)
      async function click(label){
        const b=button(label)
        assert.ok(b,file+' '+view+' '+name+' '+label)
        b.focus()
        b.click()
        await tick()
      }
      if(view!=='startup'){
        for(const label of [view,'Open t-0043','Inspect draft','Mark as read'])await click(label)
        mode=cases.rejected
        await click('Mark as unread')
        assert.match(main.textContent,/Draft hidden/)
        mode=mutate
        await click('Refresh tasks')
      }
      assert.equal(main.querySelector('.paper'),null)
      assert.equal(runInNewContext('read.size',context),view==='startup'?0:1)
      count++
      if(baseline && name!=='rejected'){
        const n={noFiles:0,noEvidence:0,missingTask:1,flaggedPartial:2,confirmedEmpty:0}[name]
        assert.ok(main.textContent.includes(n+' open tasks'))
        assert.ok(!button('Refresh tasks'))
        if(name!=='confirmedEmpty')wrongTotals++
        continue
      }
      if(design && view==='startup' && name==='missingPair'){
        // Known difference. No previous snapshot and no inventory in this study.
        assert.match(main.textContent,/1 open tasks/)
        wrongTotals++
        continue
      }
      if(name==='confirmedEmpty'||name==='confirmedClosed'){
        assert.match(main.textContent,/0 open tasks/)
      }else{
        assert.doesNotMatch(main.textContent,/open tasks/)
        assert.match(main.textContent,view==='startup'?/Tasks unavailable/:/Draft hidden/)
        const notice=document.getElementById('notice')
        assert.equal(notice.getAttribute('role'),'status')
        assert.match(notice.textContent,/unavailable/i)
        if(view!=='startup')assert.equal(focus,button('Refresh tasks'))
      }
      mode=null
      await click('Refresh tasks')
      assert.match(main.textContent,/2 open tasks/)
      assert.equal(main.querySelector('.paper'),null)
      assert.deepEqual([...main.querySelectorAll('i')].map(n=>n.textContent),
        ['Unread',view==='startup'?'Unread':'Read'])
      if(view!=='startup'){
        if(!name.startsWith('confirmed')||!design)assert.equal(focus.id,'open-t-0043')
        await click('Open t-0043')
        await click('Inspect draft')
        assert.ok(button('Mark as unread'))
      }
    }
  }
  assert.equal(wrongTotals,baseline?12:design?1:0)
  console.log(file,count,'simulated cases,',wrongTotals,'unsupported totals')
}
