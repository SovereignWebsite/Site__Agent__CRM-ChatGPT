// Test double only. A temporary SQLite file holds a synthetic VFS shared by
// two processes. No SGit methods, access credentials or real vault paths.
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as crm from './single/crm/model/crm.mjs'

export function digest(files) {
  const entries=Object.keys(files).sort().map(k=>[k,files[k]])
  return createHash('sha256').update(JSON.stringify(entries)).digest('hex')
}
// A test receipt binds review to the exact draft and base. It is not auth.
export function review(files,{path,record}) {
  return digest({base:digest(files),path,record})
}
function read(db) {
  return Object.fromEntries(db.prepare('SELECT path,value FROM files').all().map(r=>[r.path,r.value]))
}
function insert(db,path,value) {
  db.prepare('INSERT INTO files VALUES (?,?)').run(path,value)
}
function decide(db,files,draft,receipt) {
  const {path,record}=draft
  const v=crm.readVault(files)
  if(v.board_paths.tasks.has(record.id) || Object.hasOwn(files,path) ||
      [...v.tasks,...v.gone.task].some(t=>t.id===record.id))return 'occupied'
  if(crm.taskPath(v,record.id)!==path || crm.checkTask(v,record).length)return 'invalid'
  if(review(files,draft)!==receipt)return 'review again'
  insert(db,path,JSON.stringify(record))
  return 'created'
}
const self=new URL(import.meta.url)
if(process.argv[2]==='--synthetic-child' && process.send){
  const [name,action]=process.argv.slice(3)
  const db=new DatabaseSync(name,{readOnly:action==='read'})
  if(action==='read'){
    const files=read(db)
    const ids=crm.taskBoard(crm.readVault(files),Date.now()).map(t=>t.id)
    db.close()
    process.send({files,ids,revision:digest(files)})
  }else{
    db.exec('PRAGMA busy_timeout=5000')
    const go=once(process,'message')
    process.send(digest(read(db)))
    const [{draft,receipt}]=await go
    db.exec('BEGIN IMMEDIATE')
    const result=decide(db,read(db),draft,receipt)
    db.exec('COMMIT')
    db.close()
    // Intentionally lose the acknowledgement after commit and close.
    assert.equal(result,'created')
    process.disconnect()
  }
}
export async function sandbox(files,run){
  assert.equal(JSON.parse(files['manifest.json']).synthetic,true)
  const dir=mkdtempSync(join(process.cwd(),'.race-'))
  const name=join(dir,'fixture.db')
  const children=new Set()
  function start(action){
    const child=fork(self,['--synthetic-child',name,action],{execArgv:['--disable-warning=ExperimentalWarning'],timeout:10000})
    children.add(child)
    const exit=once(child,'exit').then(([code])=>{children.delete(child);return code})
    return {child,exit}
  }
  async function receive({child,exit}){
    return Promise.race([once(child,'message').then(([x])=>x),exit.then(code=>{throw Error('Missing child result '+code)})])
  }
  async function finish(worker){
    const answer=await receive(worker)
    assert.equal(await worker.exit,0)
    return answer
  }
  async function compete(base,requests){
    const workers=requests.map(()=>start('write'))
    // Release neither participant until both have read the same snapshot.
    const ready=await Promise.all(workers.map(receive))
    assert.ok(ready.every(h=>h===digest(base)))
    return Promise.all(workers.map(async(w,i)=>{
      let received=false
      w.child.on('message',()=>{received=true})
      w.child.send(requests[i])
      assert.equal(await w.exit,0)
      assert.equal(received,false)
      return 'unknown'
    }))
  }
  try{
    const db=new DatabaseSync(name)
    db.exec('CREATE TABLE files(path TEXT PRIMARY KEY,value TEXT NOT NULL)')
    for(const [p,s] of Object.entries(files))insert(db,p,s)
    db.close()
    await run(compete,()=>finish(start('read')))
  }finally{
    for(const child of children)child.kill()
    rmSync(dir,{recursive:true,force:true})
  }
}
