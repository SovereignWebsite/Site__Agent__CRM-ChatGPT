// Test siteAgent directly. The web mirror here is a disposable local copy.
import assert from 'node:assert/strict'
import test from 'node:test'
import pair from './retry-fixture.cjs'
for (const folder of ['greeting/site/app','web']) {
  const {siteAgent}=await import('./'+folder+'/ask.js')
  const {readVault}=await import('./'+folder+'/crm.mjs')
  const restricted=folder==='web'
  const files=Object.fromEntries(Object.entries(pair()).map(([path,t])=>[path,JSON.stringify(t)]))
  files['manifest.json']=JSON.stringify({schema:'crm.vault/1',name:'Example',owner:'Dev',synthetic:true})
  const vault=readVault(files)
  for(const [tool,args] of [['draft_board_item',{title:'Review',owner:'Dev',next_step:'Review dates'}],['open_page',{page:'board'}]]){
    test(folder+' '+tool, async()=>{
      const events=[],prompts=[]
      const request={tool,args,why:'Synthetic check'}
      const replies=[{tool:'crm_summary',args:{},why:'Summary'},request,{answer:'Hello'},request,{answer:'Done'}]
      const provider={async chat({messages}){
        prompts.push(messages[0].content)
        return {content:JSON.stringify(replies.shift())}
      }}
      const site=siteAgent({provider,getVault:()=>vault,getView:()=>({}),getMe:()=>'Dev',
        getPageText:()=>'Example',getNow:()=>Date.parse('2026-12-16T10:00:00Z')})
      const agent=site.create()
      const onEvent=e=>events.push(e)
      await agent.turn(site.greet,{readOnly:true,onEvent})
      assert.ok(events.some(e=>e.type==='tool'&&e.tool==='crm_summary'&&e.result.includes('Example')))
      assert.ok(prompts[0].includes('page_view'))
      for(const name of ['draft_board_item','open_page','fill_form'])assert.equal(prompts[0].includes(name),!restricted,name)
      assert.equal(events.some(e=>e.type==='proposal'),!restricted)
      events.length=0
      await agent.turn('Explicitly propose '+tool,{onEvent})
      assert.equal(events.filter(e=>e.type==='proposal').length,1)
      assert.equal(replies.length,0)
    })
  }
}
