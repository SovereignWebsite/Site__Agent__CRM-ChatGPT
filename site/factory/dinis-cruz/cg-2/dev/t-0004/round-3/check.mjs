// Node 24. Place next to the pinned round-3 preview and run node check.mjs.
// Executes the synthetic page handlers against a minimal DOM, without any host.
// Layout, tab order and real browser focus need a separate Design check.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash,webcrypto} from 'node:crypto'
import vm from 'node:vm'

const sha=data=>createHash('sha256').update(data).digest('hex')
const html=readFileSync(new URL('./preview.html',import.meta.url),'utf8')
assert.equal(sha(html),'ee4ef28437614f8e797d88aa750a60b5ee68fc1b1b058135a71e14455cb1855b')
const script=html.split('<script>')[1].split('</script>')[0]
const seen=new Set()
for(const minute of ['00','01']){
 const nodes=new Map()
 const reset=()=>['#change','#requester','#next','#why','#out','#make','#newStage','#feedback'].forEach(k=>nodes.delete(k))
 function element(id){
   if(!nodes.has(id))nodes.set(id,{value:'',innerHTML:'',textContent:'',disabled:false,
     select(){},append(button){this.button=button},showModal(){this.open=true},
     close(){this.open=false;this.onclose();reset()},replaceChildren(){this.innerHTML=''}})
   return nodes.get(id)
 }
 const $=element
 $('#source').value='a'
 $('#revision').value='00'
 const document={querySelector:$,querySelectorAll:()=>[],createElement:()=>({})}
 const context=vm.createContext({document,crypto:webcrypto})
 await vm.runInContext(script,context)
 const digest=()=>sha(vm.runInContext('JSON.stringify(sources)',context))
 const before=digest()
 const open=()=>document.onclick({target:{closest:()=>({dataset:{id:'t1'}})}})
 function proposal(name,rev){
   assert.equal($('#name').textContent,name)
   open()
   assert.equal($('#requester').value,'')
   assert.equal($('#why').value,'')
   assert.equal($('#out').value,'')
   assert.equal($('#next').value,'Check '+name+' at 01:'+rev)
   $('#requester').value=name+' tester'
   $('#why').value=name+' only'
   $('#change').oninput()
   $('#make').onclick()
   const first=$('#out').value
   $('#make').onclick()
   assert.equal($('#out').value,first)
   const p=JSON.parse(first)
   assert.equal(p.base,'2026-12-16T01:'+rev+':00Z')
   assert.equal(p.reason,name+' only')
   assert.equal(p.requester,name+' tester')
   assert.equal(p.next_step,'Check '+name+' at 01:'+rev)
   assert(!first.includes(name==='Orchard'?'Harbour':'Orchard'))
   assert(p.operation&&!seen.has(p.operation))
   seen.add(p.operation)
   $('dialog').close()
   return p
 }
 const first=proposal('Orchard','00')
 await $('#refresh').onclick()
 open()
 $('#make').onclick()
 assert.deepEqual(JSON.parse($('#out').value),first)
 $('dialog').close()
 async function choose(id,value){$(id).value=value;await $(id).onchange();assert.equal($('#error').textContent,'')}
 await choose('#source','b')
 await choose('#revision',minute)
 proposal('Harbour',minute)
 await choose('#source','a')
 await choose('#revision','00')
 proposal('Orchard','00')
 await choose('#revision','01')
 open()
 assert.match($('#feedback').textContent,/Source changed/)
 assert.equal($('#why').value,'Orchard only')
 assert($('#make').disabled)
 $('#make').onclick()
 assert.equal($('#out').value,'')
 $('#change').button.onclick()
 proposal('Orchard','01')
 assert.equal(before,digest())
 console.log('PASS Orchard 00 → Harbour '+minute+' → Orchard 00, retry, stale 01, discard. Fixture SHA-256',before)
}
assert.equal(seen.size,8)
console.log('PASS 8 distinct operations across two runs, unchanged retries reused IDs')
