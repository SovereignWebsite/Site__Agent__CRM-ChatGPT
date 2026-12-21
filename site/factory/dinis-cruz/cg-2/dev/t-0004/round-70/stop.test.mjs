// Node 24. Scripted provider and tools. No host access.
import test from 'node:test'
import assert from 'node:assert/strict'
const {createAgent}=await import(process.env.COMBINED ? './stopped/crm/llm/agent.mjs' : './trial/crm/llm/agent.mjs')

for (const point of ['before','provider','rejection','tool','between']) {
  test('cancel at '+point+' and ask again on the same session',async()=>{
    const controller=new AbortController()
    const events=[]
    let calls=0,runs=0,fresh=false
    const provider={async chat({messages}){
      calls++
      if(fresh){
        assert.ok(!JSON.stringify(messages).includes('Discard request'))
        return {content:'{"answer":"New answer"}',cost:{usd:0.02}}
      }
      if(point==='provider'||point==='rejection')controller.abort()
      if(point==='rejection')throw Error('late failure')
      return {content:'{"tool":"draft","args":{},"why":"Test"}',cost:{usd:0.01}}
    }}
    const tool={kind:point==='between'?'read':'act',name:'draft',args:{},about:'Fixture only',async run(){
      runs++
      if(point==='tool')controller.abort()
      return {proposal:{kind:'task'}}
    }}
    const app=createAgent({provider,tools:[tool]})
    if(point==='before')controller.abort()
    const res=await app.turn('Discard request',{signal:controller.signal,onEvent:e=>{
      events.push(e)
      if(point==='between'&&e.type==='tool')controller.abort()
    }})
    assert.equal(res.event.stoppedBy,'user')
    assert.equal(events.some(e=>e.type==='proposal'),false)
    assert.equal(calls,point==='before'?0:1)
    assert.equal(runs,['tool','between'].includes(point)?1:0)
    assert.equal(res.usd,['before','rejection'].includes(point)?0:0.01)
    fresh=true
    const next=await app.turn('New request')
    assert.equal(next.answer,'New answer')
    assert.equal(next.usd,res.usd+0.02)
  })
}
