import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {taskSource,reopen} from './task-source.mjs'
import {runInNewContext} from 'node:vm'

function pinned(file,sha) {
  const src = readFileSync(file,'utf8')
  assert.equal(createHash('sha256').update(src).digest('hex'),sha,file)
  return src
}
const base = JSON.parse(pinned('data.json','bd38e6ffcf5357bff4e5c8d3571f777818335b3cca02754aefb96a8bd014079f'))
const html = pinned('Queue.html','537354c57abcddb1f50daf72a2779d239ddfc4f77e737ee59fb30bac014dd45b')
const route = {dataset:'Orchard',id:'t-0043'}
const selected = taskSource(base,route)
assert.equal(reopen(base,selected).task.owner,'Dev')
const agenda = selected.link.draft
for (const change of [
  d=>d.dataset='Harbour', d=>d.links.pop(), d=>d.links.push({...d.links[1]}),
  d=>d.links[0].draft=agenda, d=>delete d.files[agenda], d=>d.links[1].revision='',
  d=>d.files['board/tasks/t-0043.json']=d.files[selected.path],
  d=>d.files[selected.path].id='t-0042',
  d=>{d.links[1].draft='other.md';d.files['other.md']='Unrelated'}
]) {
  const d=structuredClone(base)
  change(d)
  assert.equal(taskSource(d,route),undefined)
}
for (const change of [
  d=>d.files[selected.path].owner='Design', d=>d.files[selected.path].stage='done',
  d=>d.links[1].revision='r5', d=>d.files[agenda]='Edited without a revision',
  d=>d.links[1].actor='Other'
]) {
  const d=structuredClone(base)
  change(d)
  assert.equal(reopen(d,selected),undefined)
}
const next=structuredClone(base)
next.links[1].revision='r5'
assert.notEqual(taskSource(next,route).readKey,selected.readKey)
const other=structuredClone(base)
other.dataset='Harbour'
assert.notEqual(taskSource(other,{...route,dataset:'Harbour'}).readKey,selected.readKey)
assert.equal(reopen(other,selected),undefined)
console.log('9 unresolved, 5 stale, new revision unread')

// Replace only the two lookup functions in this pinned Design copy, in memory.
// The event handlers, grouping, labels, two Back actions and DOM are Design's.
const original = html.split('<script>')[1].split('</script>')[0]
const script = original.replace(/function resolve\(t\)[\s\S]*?(?=function mark)/,`
function lookup(t){return taskSource(data,{dataset:data.dataset,id:t.id})}
function resolve(t){return lookup(t)?.link}
function identity(t,l){return lookup(t).readKey}
`)
assert.ok(script.includes('function lookup(t)'))
if (process.argv[2]==='--preview') {
  const module=readFileSync(new URL('./task-source.mjs',import.meta.url),'utf8')
  writeFileSync('replay.html',html.replace(original,()=>module.replaceAll('export function ','function ')+'\n'+script),{flag:'wx'})
  console.log('Wrote replay.html on this copy')
  process.exit(0)
}
const {parseHTML} = await import(process.env.DOM_MODULE || 'linkedom/worker')
for (const dataset of ['Orchard','Harbour']) {
  for (const view of ['Today','Board','Organisation']) {
    for (const i of [0,1,2]) {
      const d=structuredClone(base)
      d.dataset=dataset
      if (dataset==='Harbour') d.files[agenda]='Harbour review at noon'
      if (i===2) d.links.push({...d.links[1]})
      const before=JSON.stringify(d)
      const {document,HTMLElement}=parseHTML(html)
      let focus
      HTMLElement.prototype.focus=function(){focus=this}
      Object.defineProperty(document,'activeElement',{configurable:true,get:()=>focus})
      const context={document,window:{syntheticParent:{snapshot:async()=>d}},taskSource,
                     scrollY:0,scrollTo:(_,y)=>context.scrollY=y}
      await runInNewContext(script,context)
      const main=document.querySelector('main')
      function click(label) {
        const b=[...document.querySelectorAll('button')].find(x=>x.textContent===label)
        assert.ok(b,label)
        b.focus()
        b.click()
        return b
      }
      click(view)
      const id=i===0?'t-0042':'t-0043'
      context.scrollY=203
      const start=click('Open '+id)
      if(i===2) {
        assert.match(main.textContent,/Source unresolved/)
        assert.doesNotMatch(main.textContent,/Inspect draft|agenda\.md|dates\.md/)
        continue
      }
      const expected=i===0?'t-0042 · working · Owner Design':'t-0043 · waiting · Owner Dev'
      assert.ok(main.textContent.includes(expected))
      assert.ok(main.textContent.includes('crm/tasks/'+id+'.json'))
      assert.ok(main.textContent.includes(d.links[i].draft))
      assert.ok(!main.textContent.includes(d.links[1-i].draft))
      context.scrollY=47
      const inspect=click('Inspect draft')
      assert.equal(main.querySelector('.paper').textContent,d.files[d.links[i].draft])
      click('Mark as read')
      click('← Back')
      assert.equal(focus,inspect)
      assert.equal(context.scrollY,47)
      click('← Back')
      assert.equal(focus,start)
      assert.equal(context.scrollY,203)
      assert.match(main.textContent,/2 open tasks/)
      assert.deepEqual([...main.querySelectorAll('i')].map(n=>n.textContent),
                       i===0?['Read','Unread']:['Unread','Read'])
      assert.equal(JSON.stringify(d),before)
      console.log(dataset,view,expected,'PASS')
    }
  }
}
console.log('12 returns and 6 ambiguous selections passed. Focus and scroll simulated.')
