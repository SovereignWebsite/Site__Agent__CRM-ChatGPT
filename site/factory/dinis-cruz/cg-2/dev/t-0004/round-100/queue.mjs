// A completed queue, a failed read and a successful empty listing are different inputs.
import assert from 'node:assert/strict'
import * as crm from './dev/crm/model/crm.mjs'
import {previewTitle} from './title-preview.mjs'
import {copy} from './copies.mjs'

export async function queue(page,folder,frames){
  const {files,list,request,path,other}=copy(folder)
  // In-memory revisions only. Retain the fixture extensions and append stage history.
  function move(snapshot,key,stage,at){
    const original=JSON.parse(snapshot[key])
    const [edit]=crm.editTaskFiles(crm.readVault(snapshot),original.id,{stage},{by:original.owner,at})
    assert.equal(edit.path,key)
    const {history,updated_at}=edit.record
    const record={...original,stage,updated_at,history}
    assert.equal(history.length,original.history.length+1)
    assert.equal(history.at(-1).stage,stage)
    const next={...snapshot,[key]:JSON.stringify(record,null,2)+'\n'}
    assert.deepEqual(crm.checkTask(crm.readVault(next),record),[])
    return next
  }
  const one=move(files,other,'done','2026-12-20T12:00:00Z')
  const done=move(one,path,'done','2026-12-20T12:01:00Z')
  const reopened=move(done,path,'working','2026-12-20T12:02:00Z')
  const preview=(snapshot,baseText)=>previewTitle(crm,{files:snapshot,list},{...request,baseText})
  assert.throws(()=>preview(done,one[path]),/Stale/)
  assert.throws(()=>preview(reopened,done[path]),/Stale/)
  // Same title, path, owner, stage and evidence as the original open record.
  assert.throws(()=>preview(reopened,one[path]),/Stale/)
  const fresh=JSON.parse(preview(reopened,reopened[path]).text)
  assert.equal(fresh.stage,'working')
  assert.deepEqual(fresh.x_evidence,JSON.parse(files[path]).x_evidence)
  assert.deepEqual(fresh.history.slice(0,-1),JSON.parse(reopened[path]).history)
  const refresh=page.locator('.task-head button')
  const rows=page.locator('.task-list summary')
  const status=page.locator('#task-status')
  const focused=target=>target.evaluate(el=>el===document.activeElement)
  async function load(snapshot,fail=[]){
    await page.evaluate(({snapshot,fail})=>{
      const data={'manifest.json':JSON.stringify({schema:'crm.vault/1',owner:'Example',name:'Example',synthetic:true,layout:'board/1'}),...snapshot}
      window.sg.vfs.list=async()=>Object.keys(data).map(path=>({path,name:path.split('/').pop(),type:'file'}))
      window.sg.vfs.readText=async key=>{
        if(fail.includes(key))throw Error('offline')
        return data[key]
      }
    },{snapshot,fail})
    await refresh.press('Enter')
    await page.waitForFunction(()=>!document.querySelector('.task-head button')?.disabled&&
      !document.querySelector('#task-status')?.textContent.includes('Reading'))
    await frames()
    if(fail.length){
      assert.match(await status.innerText(),/^Task total unavailable/)
      assert.equal(await rows.count(),0)
      assert.ok(await focused(refresh))
      return
    }
    const tasks=crm.taskBoard(crm.readVault(snapshot),Date.parse('2026-12-21T00:00:00Z'))
    assert.equal(tasks.length,Object.keys(snapshot).length)
    const count=tasks.filter(t=>t.open).length
    assert.match(await status.innerText(),new RegExp('^'+count+' open task'))
    assert.equal(await rows.count(),count)
  }
  await page.locator('nav [data-view="overview"]').click()
  await load(one)
  await rows.first().press('Enter')
  await frames()
  assert.equal(await page.locator('.task-list details[open] dd').last().innerText(),path)
  await load(done,[path])
  await load(done,[path,other])
  await load(done)
  assert.ok(await focused(refresh))
  await load({})
  assert.ok(await focused(refresh))
  await load(reopened)
  assert.ok(await focused(refresh))
  assert.equal(await page.locator('.task-list details[open]').count(),0)
  await rows.first().press('Enter')
  await frames()
  assert.equal(await page.locator('.task-list details[open] dd').last().innerText(),path)
  return {staleRejected:3,reopened:true}
}
