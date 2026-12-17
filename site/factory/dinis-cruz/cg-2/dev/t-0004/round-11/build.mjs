// Run on a disposable copy. Save round-10/review.html as baseline.html.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {checkedListing} from './listing.mjs'
const hash=s=>createHash('sha256').update(s).digest('hex')
let html=readFileSync('baseline.html','utf8')
assert.equal(hash(html),'3237a1027bcc193aeda667638f1ef501a0154a3b0480575ebd2e0236f85aff5a')
function replace(a,b){
  assert.equal(html.split(a).length,2,a)
  html=html.replace(a,()=>b)
}
replace('<option>Orchard · edited r4</option>',
  '<option>Orchard · partial list</option><option>Orchard · confirmed empty</option><option>Orchard · edited r4</option>')
replace('function controls(){',checkedListing.toString()+'\nfunction controls(){')
replace('} else if(picker.selectedIndex===4){',`} else if(picker.selectedIndex===4){
        fresh.files={}
      } else if(picker.selectedIndex===5){
        fresh.files={}
        fresh.links=[]
        fresh.complete=true
      } else if(picker.selectedIndex===6){`)
const begin=html.indexOf('    if(!text(fresh?.dataset)')
const end=html.indexOf('  function detail(t,l)',begin)
assert.ok(begin>0 && end>begin)
html=html.slice(0,begin)+`    return validated(fresh)
  }

  // Only these synthetic datasets have a known inventory without the hint.
  function validated(fresh){
    const expected=['Orchard','Harbour'].includes(fresh?.dataset)
      ? new Set(['t-0042','t-0043']) : undefined
    return checkedListing(fresh,expected)
  }

  function loadList(selected,y,empty=false,changed=false){
    const id=selected?.task.id
    const retry=btn('Refresh tasks',async()=>{
      if(retry.disabled)return
      retry.disabled=true
      notice.textContent='Refreshing…'
      try {
        const fresh=await snapshot()
        if(retry.isConnected)render(fresh,selected,y)
      } catch {
        if(retry.isConnected)loadList(selected,y)
      }
    },'primary')
    nav.replaceChildren()
    const title=empty?'0 open tasks':id?'Draft hidden':'Tasks unavailable'
    const message=empty?'Refresh to check for new work.':
      'Read marks are unchanged. Refresh to check the full task list.'
    main.replaceChildren(el('article',el('h1',title),el('p',message),retry))
    notice.textContent=empty?'No open tasks in this snapshot.':
      changed?'The selection changed. Refresh and select the task again.':'Task count unavailable. Try refreshing again.'
    retry.focus()
  }

`+html.slice(end)
replace('let current\n        try { current=reopen(await snapshot(),selected) } catch {}',
  'let current,listing\n        try { listing=await snapshot(); current=reopen(listing.snapshot,selected) } catch {}')
replace('if(!current)return loadList(selected,y)','if(!current)return loadList(selected,y,false,!!listing)')
const renderStart=html.indexOf('  function render(fresh){')
const renderEnd=html.indexOf('  return {taskButton,start:',renderStart)
assert.ok(renderStart>begin && renderEnd>renderStart)
html=html.slice(0,renderStart)+`  function render({snapshot:fresh,open},selected,y){
    data=fresh
    document.querySelector('#source').textContent=data.dataset+' / Read only'
    if(!open)return loadList(selected,y,true)
    show(view)
    if(!selected)return
    const id=selected.task.id
    const target=document.getElementById('open-'+id)
    if(!target){
      notice.textContent='The selected task is no longer listed.'
      return
    }
    const latest=taskSource(fresh,{dataset:selected.dataset,id})
    notice.textContent=latest && latest.readKey===selected.readKey && latest.body!==selected.body
      ? 'Text changed under '+latest.link.revision+'. '+(read.has(latest)?'Previously read.':'Unread.')+' Select the task again.'
      : 'Check the source and select the task again.'
    scrollTo(0,y)
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
  }
`+html.slice(renderEnd)
replace("=>t.schema==='crm.task/1'", "=>t?.schema==='crm.task/1'")
writeFileSync('review.html',html,{flag:'wx'})
console.log('review.html',hash(html))
