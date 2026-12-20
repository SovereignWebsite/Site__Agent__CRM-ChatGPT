// Synthetic owner-store contract, adapting the process barrier from round 17.
// SQLite implements a test double only. CRM files remain ordinary JSON.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fork} from 'node:child_process'
import {once} from 'node:events'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {applyReviewed} from './reviewed.mjs'
import {readBack} from './readback.mjs'
import {readVault,taskBoard,checkTask} from './dev/crm/model/crm.mjs'

const id='t-0043',owner='Dev',datasetId='sample',base='2026-12-16T09:05:00Z',at='2026-12-19T12:00:00Z'
const initial={schema:'crm.task/1',id,title:'Schedule',owner,stage:'working',updated_at:base,
  next_step:'Compare slots',history:[],custom:{rank:0,flag:false,unused:null,order:[2,1]}}
const proposal={schema:'crm.change-proposal/1',id,owner,base,stage:'working',requester:'Design',
  reason:'New schedule',next_step:'Check Monday',operation:'review-a'}
const pathFor=dir=>dir+'/tasks/'+id+'.json'
const scope=dir=>({datasetId,path:pathFor(dir)})
function snapshot(db){
  const row=db.prepare('SELECT * FROM fixture').get()
  return {datasetId:row.dataset,path:row.path,version:row.rev,recordRevision:String(row.rev),
    record:JSON.parse(row.payload)}
}
function view(s){
  return readVault({[s.path]:JSON.stringify(s.record),'manifest.json':JSON.stringify({schema:'crm.vault/1',synthetic:true})})
}
async function child(){
  const [name,action]=process.argv.slice(3)
  const db=new DatabaseSync(name,{readOnly:action==='pull'})
  db.exec('PRAGMA busy_timeout=5000')
  try{
    const [{origin}]=await once(process,'message')
    if(action==='pull'){
      const s=snapshot(db),v=view(s)
      assert.deepEqual(v.tasks[0],s.record)
      assert.equal(v.board_paths.tasks.get(id),s.path)
      assert.deepEqual(taskBoard(v,Date.parse(at)).map(t=>t.id),[id])
      process.send(s)
      return
    }
    const p=origin.proposal
    const store={actor:owner,writable:true,latest:async()=>snapshot(db),
      compareAndSwap:async(key,version,record)=>{
        assert.equal(action,'race','retry attempted a second write')
        assert.deepEqual(checkTask(view(snapshot(db)),record),[])
        // Save the exact intent in the parent before either writer can commit.
        const release=once(process,'message')
        process.send({version,intent:{datasetId,path:origin.path,proposal:p,record}})
        const [signal]=await release
        if(signal==='interrupt'){
          db.close()
          process.exit(23)
        }
        // The store enforces identity, location, permission and revision in one statement.
        const result=db.prepare(`UPDATE fixture SET payload=?,rev=rev+1
          WHERE task=? AND dataset=? AND path=? AND rev=? AND actor=? AND writable=1`)
          .run(JSON.stringify(record),key,datasetId,origin.path,version,owner)
        if(result.changes===1){
          // Drop the acknowledgement after SQLite has committed. No result message.
          db.close()
          process.exit(23)
        }
        return false
      }}
    let outcome
    try{outcome=await applyReviewed(store,origin,p,at)}
    catch(e){outcome=e.message}
    process.send({outcome})
  }finally{db.close();process.disconnect()}
}

function start(name,action,origin){
  const c=fork(new URL(import.meta.url),['--child',name,action],{
    execArgv:['--disable-warning=ExperimentalWarning'],timeout:15000})
  let ready,answer
  const gate=new Promise(resolve=>{ready=resolve})
  c.on('message',m=>{if(m.intent)ready(m);else answer=m})
  const finish=once(c,'exit').then(([code])=>{
    if(code===23)return {outcome:'unknown'}
    assert.equal(code,0)
    assert.ok(answer)
    return answer
  })
  c.send({origin})
  return {c,finish,gate:Promise.race([gate,finish])}
}

async function compete(dir,mode){
  const root=mkdtempSync(join(process.cwd(),'.owner-'))
  const name=join(root,'synthetic.db')
  const db=new DatabaseSync(name)
  const workers=[]
  function launch(...args){const w=start(name,...args);workers.push(w);return w}
  try{
    db.exec('CREATE TABLE fixture(task TEXT PRIMARY KEY,dataset TEXT,path TEXT,rev INTEGER,actor TEXT,writable INTEGER,payload TEXT)')
    db.prepare('INSERT INTO fixture VALUES(?,?,?,1,?,1,?)').run(id,datasetId,pathFor(dir),owner,JSON.stringify(initial))
    const other=mode==='identical'?proposal:{...proposal,next_step:'Check Tuesday',
      operation:mode==='same operation'?proposal.operation:'review-b'}
    const origins=[proposal,other].map(p=>({...scope(dir),proposal:p,recordRevision:'1'}))
    const pair=origins.map(o=>launch('race',o))
    const ready=await Promise.all(pair.map(w=>w.gate))
    assert.deepEqual(ready.map(m=>m.version),[1,1])
    const intents=ready.map(m=>m.intent)
    if(mode==='move and return'){
      const move=db.prepare('UPDATE fixture SET path=?,rev=rev+1')
      move.run(pathFor(dir==='crm'?'board':'crm'))
      move.run(pathFor(dir))
      assert.deepEqual(snapshot(db).record,initial)
    }
    if(mode==='revoke')db.exec('UPDATE fixture SET writable=0')
    pair.forEach((w,i)=>w.c.send(mode==='both interrupted'||(mode==='both unknown'&&i===0)?'interrupt':'go'))
    const results=(await Promise.all(pair.map(w=>w.finish))).map(r=>r.outcome)
    const pull=()=>launch('pull').finish
    const saved=await pull()
    const verify=async()=>Promise.all(intents.map(i=>readBack(i,pull)))
    if(mode==='both interrupted'){
      assert.deepEqual(results,['unknown','unknown'])
      assert.equal(saved.version,1)
      assert.deepEqual(saved.record,initial)
      assert.deepEqual(await verify(),['unverified','unverified'])
      return
    }
    if(mode==='move and return'||mode==='revoke'){
      assert.deepEqual(results,['concurrent update','concurrent update'])
      assert.deepEqual(saved.record,initial)
      assert.equal(saved.version,mode==='revoke'?1:3)
      assert.deepEqual(await verify(),['unverified','unverified'])
      if(mode==='move and return')assert.equal((await launch('retry',origins[0]).finish).outcome,'Record changed')
      return
    }
    if(mode==='both unknown')assert.deepEqual(results,['unknown','unknown'])
    else assert.deepEqual([...results].sort(),['concurrent update','unknown'])
    // Determine which content survived from a new read, never from exit order.
    const status=await verify()
    const winner=status.indexOf('matches read-back'),loser=1-winner
    assert.ok(winner>=0)
    if(mode==='both unknown')assert.equal(winner,1)
    if(mode!=='identical')assert.equal(results[winner],'unknown')
    assert.equal(saved.version,2)
    assert.equal(saved.record.history.length,1)
    assert.deepEqual(saved.record,intents[winner].record)
    assert.deepEqual(saved.record.custom,initial.custom)
    assert.equal(status[winner],'matches read-back')
    assert.equal(status[loser],mode==='identical'?'matches read-back':'unverified')
    for(const i of [winner,loser]){
      const retry=await launch('retry',origins[i]).finish
      assert.equal(retry.outcome,i===winner||mode==='identical'?'already recorded':'Record changed')
    }
    assert.deepEqual(await pull(),saved)
    const later={...saved.record,stage:'parked'}
    db.prepare('UPDATE fixture SET payload=?,rev=rev+1').run(JSON.stringify(later))
    assert.equal(await readBack(intents[winner],pull),'history only')
    assert.equal((await launch('retry',origins[winner]).finish).outcome,'already recorded')
    assert.deepEqual((await pull()).record,later)
  }finally{
    for(const w of workers)if(w.c.exitCode===null)w.c.kill()
    await Promise.allSettled(workers.map(w=>w.finish))
    db.close()
    rmSync(root,{recursive:true,force:true})
  }
}
if(process.argv[2]==='--child'&&process.send)await child()
else for(const dir of ['crm','board'])for(const mode of ['different','identical','same operation','move and return','revoke','both unknown','both interrupted'])
  test(dir+' / '+mode,()=>compete(dir,mode))
