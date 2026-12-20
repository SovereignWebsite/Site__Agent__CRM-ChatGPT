import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compareFolders} from './folders.mjs'

for (const dir of ['crm','board']) for (const mode of [
  'one level','matching','partial','replacement','other folder','missing','malformed',
  'duplicate','unreadable','fallback','abort root','abort child','revised','empty'
]) test(dir+' '+mode, async()=>{
  const folder=dir+'/tasks/'
  const row={path:folder+'marker.json',blob_id:'marker-original'}
  const controller=new AbortController()
  const seen=[]
  const report=await compareFolders(async prefix=>{
    seen.push(prefix)
    if (!prefix && mode==='fallback') throw Error('marker')
    if (!prefix || prefix==='/') {
      if (mode==='abort root') {controller.abort(); throw Error('marker')}
      if (mode==='one level') return [{name:'crm/'},{name:'board/'}]
      return mode==='empty'?[]:[row,{path:'subvaults/crm-ui/app.js'}]
    }
    if(mode==='abort child') controller.abort()
    if(prefix!==folder) return []
    switch(mode){
      case 'other folder': return [{path:'wrong/tasks/marker.json'}]
      case 'missing': return null
      case 'unreadable': throw Error('marker')
      case 'malformed': return [row,{}]
      case 'duplicate': return [row,{name:'marker.json'}]
      case 'replacement': return [{path:'next.json'}]
      case 'partial': return [row,{name:'next.json'}]
      case 'revised': return [{...row,blob_id:'marker-new'}]
      case 'empty': return []
      default: return [{name:'marker.json'}]
    }
  },{signal:controller.signal})
  assert.ok(!JSON.stringify(report).includes('marker'))
  assert.equal(report.calls,seen.length)
  if(mode.startsWith('abort')) {
    assert.deepEqual(report,{status:'cancelled',calls:mode==='abort root'?1:2})
  } else if(['other folder','missing','unreadable','malformed','duplicate'].includes(mode)) {
    assert.deepEqual(report,{status:'unavailable',calls:seen.length})
  } else {
    assert.deepEqual(seen,mode==='fallback'?['','/','crm/tasks/','board/tasks/']:['','crm/tasks/','board/tasks/'])
    assert.equal(report.status,['matching','empty','fallback'].includes(mode)?'same paths':'different')
    assert.equal(report[dir].rootOnly,Number(mode==='replacement'))
    assert.equal(report[dir].folderOnly,Number(['one level','partial','replacement'].includes(mode)))
    assert.equal(report[dir].changed,Number(mode==='revised'))
    assert.equal(report[dir].compared,Number(['revised','partial'].includes(mode)))
  }
})
