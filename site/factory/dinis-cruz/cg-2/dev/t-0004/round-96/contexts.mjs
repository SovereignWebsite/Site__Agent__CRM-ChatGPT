import assert from 'node:assert/strict'

// Run inside the round 95 read-only browser fixture, after the Unicode edit.
// Two editors share the same control labels and can be open together.
export async function contexts({p,cdp,build,b,path,other,row,sibling,tab,frames,reload,focused}){
  const scoped=build==='scoped'
  const byPath=p.locator('#draft-check-path')
  const shared=byPath.locator('textarea')
  const general=p.getByRole('button',{name:'Check a draft by path'})
  const toggle=task=>task.locator('button[aria-expanded]')
  const paste=path+'\n'+b[path]
  const calls=()=>p.evaluate(()=>window.calls)
  let distinct=0
  async function inspect(task,key){
    const expected='Compare a draft · '+JSON.parse(b[key]).id
    assert.equal(await toggle(task).innerText(),expected)
    assert.equal(await task.locator('dd').last().innerText(),key)
    const {root}=await cdp.send('DOM.getDocument')
    async function read(selector){
      const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector})
      const {nodes}=await cdp.send('Accessibility.getPartialAXTree',{nodeId,fetchRelatives:false})
      assert.equal(nodes[0].ignored,false)
      return [nodes[0].name.value,nodes[0].description?.value||'']
    }
    for(const [selector,name] of [
      ['textarea','Paste the path from Ask on line 1 and the JSON below it'],
      ['.draft-actions button:first-child','Compare text'],
      ['.draft-actions button:last-child','Cancel']
    ]){
      const global=await read('#draft-check-path '+selector)
      const local=await read('details[data-path="'+key+'"] '+selector)
      const hint=selector==='textarea'?'Reopen the vault first. This compares only the open copy. Line endings and one final newline are ignored.':''
      for(const [pair,context] of [[global,'Check a draft by path'],[local,expected]]){
        assert.deepEqual(pair,[name,scoped?[context,hint].filter(Boolean).join(' '):hint])
      }
      if(global[1]!==local[1])distinct++
    }
  }

  const start=await calls()
  await general.press('Enter')
  await shared.fill(paste)
  await toggle(row).press('Enter')
  await row.locator('textarea').fill(other+'\n'+b[other])
  await inspect(row,path)
  await sibling.locator('summary').press('Enter')
  await frames()
  assert.equal(await row.locator('textarea').inputValue(),'')
  assert.equal(await shared.inputValue(),paste)
  await toggle(sibling).press('Enter')
  const field=sibling.locator('textarea')
  assert.equal(await field.inputValue(),'')
  await field.fill(paste)
  await inspect(sibling,other)
  await tab()
  await tab('Enter')
  assert.match(await sibling.locator('[role=status]').innerText(),/Different path/)
  assert.ok(await focused(toggle(sibling)))
  for(const action of ['Escape','Cancel']){
    await toggle(sibling).press('Enter')
    await field.fill(other+'\n'+b[other])
    if(action==='Escape')await tab('Escape')
    else await sibling.getByRole('button',{name:'Cancel',exact:true}).press('Enter')
    assert.ok(await focused(toggle(sibling)))
    assert.equal(await field.inputValue(),'')
    assert.equal(await shared.inputValue(),paste)
  }
  await byPath.getByRole('button',{name:'Compare text',exact:true}).press('Enter')
  assert.match(await p.locator('#draft-check-path-result').innerText(),/t-0042 .*matches this copy/)
  assert.equal(await calls(),start)

  // Check the same controls after the selected task changes position and DOM index.
  const moved={...b,[other]:JSON.stringify({...JSON.parse(b[other]),next_step_due:'2026-12-23'},null,2)+'\n'}
  await reload(moved)
  assert.ok(await focused(sibling.locator('summary')))
  assert.equal(await p.locator('.task-list details').first().getAttribute('data-path'),other)
  await tab('Space')
  await frames()
  await general.press('Enter')
  await shared.fill(paste)
  await toggle(sibling).press('Enter')
  await field.fill(other+'\n'+b[other])
  await inspect(sibling,other)
  const handles=await Promise.all([shared.elementHandle(),field.elementHandle()])
  await reload(moved,'one')
  for(const handle of handles)assert.equal(await handle.evaluate(el=>el.value),'')
  assert.equal(await p.locator('.draft-check').count(),0)
  assert.match(await p.locator('#task-status').innerText(),/unavailable/)
  await reload(moved)
  assert.ok(await focused(sibling.locator('summary')))
  await tab('Enter')
  await frames()
  for(const control of [shared,field])assert.equal(await control.inputValue(),'')
  assert.equal(distinct,scoped?9:0)
  return distinct
}
