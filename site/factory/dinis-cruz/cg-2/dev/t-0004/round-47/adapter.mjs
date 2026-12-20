// t-0004. No network or filesystem authority. The owner store supplies authenticated identity and atomic compare-and-swap.
import {TASK_STAGES} from './board.mjs'
const requireThat=(ok,why)=>{if(!ok) throw Error(why)}
export function indexTasks(entries){
  const byId=new Map()
  for(const [path,t] of entries){
    const m=/^(?:crm|board)\/tasks\/([a-z0-9_-]+)(\/task)?\.json$/.exec(path)
    requireThat(m && t?.schema==='crm.task/1' && /^[a-z0-9_-]+$/.test(t.id) &&
      (m[1]===t.id || (m[2] && m[1].startsWith(t.id+'-'))) &&
      t.title && t.owner && TASK_STAGES.some(s=>s.id===t.stage),'invalid '+path)
    requireThat(!byId.has(t.id),'duplicate '+byId.get(t.id)?.path+' and '+path)
    byId.set(t.id,{path,t,evidence:(m[2]?path.slice(0,-9):path.slice(0,-5)+'/')+'evidence/'})
  }
  return byId
}
export function validate(p){
  requireThat(p?.schema==='crm.change-proposal/1' &&
    ['id','base','requester','owner','stage','next_step','reason','operation'].every(k=>typeof p[k]==='string'&&p[k].trim()) &&
    Number.isFinite(Date.parse(p.base)) && TASK_STAGES.some(s=>s.id===p.stage),'incomplete proposal')
}
export async function apply(store,p,now){
  validate(p)
  const {record:r,version}=await store.latest(p.id)
  requireThat(r.id===p.id && r.owner===p.owner && store.actor===r.owner,'owner required')
  const prior=(r.history||[]).find(h=>h.operation===p.operation)
  if(prior){
    requireThat(Object.keys(p).every(k=>prior.proposal?.[k]===p[k]),'operation conflict')
    return 'already recorded'
  }
  requireThat(store.writable,'read only')
  requireThat(r.updated_at===p.base && Date.parse(now)>Date.parse(p.base),'stale base')
  const history=[...(r.history||[]),{stage:p.stage,by:store.actor,owner:r.owner,at:now,operation:p.operation,proposal:{...p}}]
  const result={...r,history,stage:p.stage,next_step:p.next_step,updated_at:now}
  requireThat(await store.compareAndSwap(p.id,version,result),'concurrent update')
  return 'pending verification'
}
export async function verify(pull,p){
  const r=await pull(p.id)
  return r?.id===p.id && r.history?.some(h=>h.operation===p.operation && h.by===p.owner &&
    Object.keys(p).every(k=>h.proposal?.[k]===p[k])) ? 'recorded in pulled history':'unverified'
}
export function project(source,optIn=false){
  if(!optIn)return {state:'disabled'}
  const {vault,at,id}=source||{}
  const meta={vault,at,id}
  if(!vault||!id||!Number.isFinite(Date.parse(at))||!Array.isArray(source.tasks)||!source.decision||!source.links)
    return {...meta,state:'unavailable'}
  const {tasks,decision,links}=source
  const linked=tasks.filter(t=>links.includes(t.id))
  const cleared=t=>t.wait===decision.id && decision.answer?.by && decision.answer?.at && decision.answer?.option
  return {...meta,state:'observed',edges:tasks.filter(t=>t.wait).map(t=>({from:t.id,verb:'waits_for',to:t.wait,source:vault,at,field:'wait'})),waiting:tasks.filter(t=>t.wait&&!cleared(t)).map(t=>t.id),
    unavailable:linked.filter(t=>!t.deployed).map(t=>t.id),
    open:!(links.length && new Set(links).size===links.length && linked.length===links.length &&
      links.every(id=>linked.some(t=>t.id===id && t.deployed && t.pass && (!t.wait||cleared(t)))) && source.accepted?.by && source.accepted?.at)}
}
export async function evidenceState(paths,read){
  if(!Array.isArray(paths))return {state:'unavailable'}
  if(!paths.length)return {state:'absent',items:[]}
  const items=await Promise.all(paths.map(async path=>{
    try{const bytes=await read(path);if(!bytes?.byteLength)throw Error();return {path,state:'loaded'}}
    catch{return {path,state:'unavailable'}}
  }))
  return {state:items.some(x=>x.state==='unavailable')?'incomplete':'loaded',items}
}
