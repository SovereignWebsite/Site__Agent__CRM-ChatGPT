// Counts only. Pass a synthetic list function, never a writable host.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {listingShape} from './shape.mjs'

for(const root of ['subvaults','crm-ui-fallback','.vault','.sg_vault']){
  for(const mode of ['mixed','empty','recursive','failure','fallback']){
    test(root+' '+mode,async()=>{
      const calls=[]
      const result=await listingShape(async prefix=>{
        calls.push(prefix)
        if(!prefix&&mode==='fallback')throw Error('synthetic-marker')
        if(!prefix||prefix==='/'){
          const rows=[{name:'crm/'},{name:'board/'},{path:'/'+root+'/synthetic-marker'}]
          if(mode==='recursive')rows.push({path:'crm/tasks/example.json'})
          return rows
        }
        if(mode==='failure')throw Error('synthetic-marker')
        if(mode==='empty')return []
        return prefix==='crm/tasks/'?[{name:'one.json'}]:[{path:'board/tasks/two.json'}]
      })
      assert.equal(result.excludedNested,1)
      assert.ok(!JSON.stringify(result).includes('synthetic-marker'))
      if(mode==='recursive'){
        assert.equal(result.recursive,1)
        assert.deepEqual(calls,[''])
      }else if(mode==='failure'){
        assert.equal(result.status,'unavailable')
        assert.deepEqual(calls,['','crm/tasks/'])
      }else{
        assert.equal(result.status,'nested paths only in excluded folders')
        assert.deepEqual(calls,mode==='fallback'?['','/','crm/tasks/','board/tasks/']:['','crm/tasks/','board/tasks/'])
        assert.equal(result.full,mode==='empty'?0:1)
        assert.equal(result.name,mode==='empty'?0:1)
      }
    })
  }
}
