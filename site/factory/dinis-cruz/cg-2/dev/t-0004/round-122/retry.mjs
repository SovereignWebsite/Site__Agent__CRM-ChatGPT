// Only called by the disposable SGit runner. All paths come from copy(root).
import assert from 'node:assert/strict'
import {unlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import * as crm from './dev/crm/model/crm.mjs'
import {committedBoard} from './committed-tasks.mjs'
import {checkDownload} from './check-download.mjs'

export async function verifyRetries({root,vault,id,seed,sgit,drafts,view}) {
  const {path,other,files,list} = seed
  const revised = Object.fromEntries(list.map(p=>[p,files[p].replace('"revision": "r2"','"revision": "r3"')]))
  for (const p of list) assert.notEqual(revised[p],files[p])
  const manifest = JSON.stringify({schema:'crm.vault/1',synthetic:true,layout:'board/1'})
  writeFileSync(join(vault,'manifest.json'),manifest,{flag:'wx'})
  sgit('commit','-m','Declare the synthetic board','manifest.json')

  function commit(records) {
    for (const p of list) writeFileSync(join(vault,p),records[p])
    sgit('commit','-m','Replace both synthetic evidence revisions',path,other)
  }
  const compare = s=>drafts.map(d=>checkDownload(crm,id,s,d.json))
  const reader = {
    id,
    history:()=>JSON.parse(sgit('history','log','-n','1','--json')),
    list:prefix=>{
      assert.equal(prefix,'')
      return JSON.parse(sgit('ls','--json')).map(e=>e.path).sort()
    },
    readText:p=>sgit('cat',p)
  }
  const unused = root==='crm'?'board':'crm'
  assert.deepEqual(JSON.parse(sgit('ls','--json',unused+'/tasks')),[])
  const start = await committedBoard(crm,reader)
  assert.equal(start.state,'complete')
  assert.equal(start.open,2)
  assert.deepEqual(compare(start.snapshot),['same base','same base'])

  for (const mode of ['target first','sibling first','empty listing']) {
    const empty = mode==='empty listing'
    const order = mode==='sibling first'?[other,path]:[path,other]
    if (empty) {
      // The runner owns this temporary vault. Only remove the two fixtures.
      for (const p of list) unlinkSync(join(vault,p))
      sgit('commit','-m','Keep only the synthetic manifest')
      const stable = await committedBoard(crm,reader)
      assert.equal(stable.state,'empty')
      assert.equal(stable.open,0)
      assert.deepEqual(stable.snapshot.list,[])
    }
    const calls = []
    let moved = false
    const observed = {}
    const race = {
      ...reader,
      list(prefix) {
        const inventory = reader.list(prefix)
        calls.push('list')
        if (empty && !moved) {
          assert.deepEqual(inventory,['manifest.json'])
          commit(revised)
          moved = true
        }
        return mode==='sibling first'?inventory.reverse():inventory
      },
      readText(p) {
        const text = reader.readText(p)
        calls.push(p)
        if (p!=='manifest.json') observed[p] = text
        if (!moved && p===order[0]) {
          commit(revised)
          moved = true
        }
        return text
      }
    }
    const interrupted = await committedBoard(crm,race)
    assert.deepEqual(interrupted,{state:'changed'})
    assert.equal(moved,true)
    assert.deepEqual(calls,['list','manifest.json',...empty?[]:order])
    if (!empty) {
      assert.equal(observed[order[0]],files[order[0]])
      assert.equal(observed[order[1]],revised[order[1]])
    }
    calls.length=0
    const retry = await committedBoard(crm,race)
    assert.deepEqual(calls,['list','manifest.json',...order])
    assert.equal(retry.state,'complete')
    assert.equal(retry.open,2)
    for (const p of list) assert.equal(retry.snapshot.files[p],revised[p])
    assert.deepEqual(compare(retry.snapshot),['source changed','source changed'])
    await view(retry.snapshot,['The task changed','The task changed'])
    console.log(root+' | '+mode+' | changed only | fresh list, two r3 tasks, both drafts stale')
    commit(files)
  }
}
