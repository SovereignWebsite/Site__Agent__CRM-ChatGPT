// Disposable copy only. Generate replay.html with round-8/check.mjs --preview,
// then run node refresh.mjs in the same directory. No network or file updates.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pageMarks} from './marks.mjs'
import assert from 'node:assert/strict'
const html=readFileSync('replay.html','utf8')
const digest=s=>createHash('sha256').update(s).digest('hex')
assert.equal(digest(html),'ac7bf2bff486ccac20842d2dc0d554ca6a2bf42c9f17b48b0be30f1fcbf2e493')

// Keep the queue and the round 8 resolver. A parent must supply coherent snapshots.
// Only the synthetic standalone example can use the local source switch.
function controls(){
  const host=window.syntheticParent
  const picker=document.querySelector('select')
  const notice=document.querySelector('#notice')
  picker.parentNode.hidden=!!host

  async function snapshot(){
    const fresh=host ? structuredClone(await host.snapshot()) :
      JSON.parse(document.querySelector('#example').textContent)
    if(!host){
      const link=fresh.links[1]
      if(picker.selectedIndex===1){
        fresh.dataset='Harbour'
        fresh.files[link.draft]='Check the harbour schedule.'
      } else if(picker.selectedIndex===2){
        link.revision='r5'
        fresh.files[link.draft]='Updated agenda for review.'
      } else if(picker.selectedIndex===4){
        fresh.files[link.draft]='Can we move the review to Friday?'
      } else if(picker.selectedIndex===3) throw Error('Offline')
    }
    if(!text(fresh?.dataset)||!Array.isArray(fresh.links)||!fresh.files||
       typeof fresh.files!=='object'||Array.isArray(fresh.files)) throw Error('Incomplete source')
    return fresh
  }

  function loadList(selected,y){
    const id=selected?.task.id
    const refresh=btn('Refresh tasks',async()=>{
      if(refresh.disabled)return
      refresh.disabled=true
      notice.textContent='Refreshing…'
      try {
        const fresh=await snapshot()
        if(!refresh.isConnected)return
        render(fresh)
        const target=id && document.getElementById('open-'+id)
        if(target){
          const latest=taskSource(fresh,{dataset:selected.dataset,id})
          notice.textContent=latest && latest.readKey===selected.readKey && latest.body!==selected.body
            ? 'Text changed under '+latest.link.revision+'. '+(read.has(latest)?'Previously read.':'Unread.')+' Select the task again.'
            : 'Check the source and select the task again.'
          scrollTo(0,y)
          target.focus({preventScroll:true})
          target.scrollIntoView({block:'nearest'})
        }else if(id)notice.textContent='The selected task is no longer listed.'
      } catch {
        if(refresh.isConnected){
          notice.textContent='Source unavailable. Try refreshing again.'
          refresh.disabled=false
          refresh.focus()
        }
      }
    },'primary')
    nav.replaceChildren()
    main.replaceChildren(el('h1',id?'Draft hidden':'Source unavailable'),
      el('p','Read marks are unchanged. Refresh to check the current task list.'),refresh)
    main.focus()
  }

  function detail(t,l){
    const selected=lookup(t), y=scrollY
    function guarded(label,action){
      const button=btn(label,async()=>{
        if(button.disabled)return
        button.disabled=true
        const paper=main.querySelector('.paper')
        if(paper)paper.hidden=true
        notice.textContent='Checking the selected draft…'
        let current
        try { current=reopen(await snapshot(),selected) } catch {}
        // Back and view changes detach this action. Never resume a previous visit.
        if(!button.isConnected)return
        notice.textContent=''
        if(!current)return loadList(selected,y)
        button.disabled=false
        button.focus({preventScroll:true})
        if(paper)paper.hidden=false
        action(current)
      },'primary')
      return button
    }
    open(()=>{
      main.append(el('h1',t.title),el('b',t.id+' · '+t.stage+' · Owner '+t.owner))
      if(!selected)return main.append(el('p','Source unresolved. Check the draft link.'))
      const inspect=guarded('Inspect draft',current=>open(()=>{
        const mark=guarded('',verified=>{
          read.toggle(verified)
          update()
        })
        function update(){mark.textContent=read.has(current)?'Mark as unread':'Mark as read'}
        update()
        main.append(el('h1',t.title),el('b',t.id+' · Draft only'),box('paper',current.body),
          el('p',el('small',l.draft+' · '+l.revision)),mark)
      }))
      main.append(box('grid',el('article',el('small',l.person+' · '+l.org),
        el('h2','Next · '+l.actor),el('p',t.next_step),inspect),
        el('article',el('h2','Evidence'),el('p',selected.path),
          el('p','Task updated '+t.updated_at),el('small',l.draft+' · '+l.revision))))
    })
  }
  function taskButton(t,l){
    const b=btn('Open '+t.id, () => detail(t,l),'primary')
    b.id='open-'+t.id
    b.setAttribute('aria-describedby','status-'+t.id)
    return b
  }
  function render(fresh){
    data=fresh
    document.querySelector('#source').textContent=data.dataset+' / Read only'
    show(view)
  }
  return {taskButton,start:()=>snapshot().then(render).catch(()=>loadList())}
}
const output=html
  .replace('read=new Set()',()=> 'read=pageMarks()\n'+pageMarks.toString())
  .replace(/function identity.*\n/,'')
  .replace('read.has(identity(t,l))','read.has(lookup(t))')
  .replace(' status.refresh='," status.id='status-'+t.id\n status.refresh=")
  .replace("btn('Open '+t.id,()=>detail(t,l),'primary')",'taskButton(t,l)')
  .replace('<nav','<label>Simulated parent <select><option>Orchard</option><option>Harbour</option><option>Orchard · revised</option><option>Offline</option><option>Orchard · edited r4</option></select></label><p id="notice" role="status"></p><nav')
  .replace(/function detail\(t,l\)\{[\s\S]*?(?=function show\(v\))/,
    ()=>controls.toString()+'\nconst {taskButton,start}=controls()\n')
  .replace(' view=v'," document.querySelector('#notice').textContent=''\n view=v")
  .replace('  main.replaceChildren(...previous)',"  document.querySelector('#notice').textContent=''\n  main.replaceChildren(...previous)")
  .replace(/\(async\(\)=>\{\n const host=[\s\S]*?<\/script>/,'start()\n</script>')
writeFileSync('review.html',output,{flag:'wx'})
console.log('review.html',digest(output))
