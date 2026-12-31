import {reader} from './reader.mjs'
import * as crm from './crm.mjs'
import {taskCoverage} from './title-preview.mjs'

// Read-only check for a synthetic two-task copy. The caller supplies the
// observed identity and revision separately from the portable records.
export async function verifyRead(vfs,observed,check){
  const {listAll,readSome}=reader({
    async list(prefix){
      const entries=await vfs.list(prefix)
      if(!Array.isArray(entries) || entries.some(e=>!e || !String(e.path || e.name || '').trim()))
        throw new Error('Invalid listing')
      return entries
    },
    readText:path=>vfs.readText(path)
  })
  let entries
  try { entries=await listAll() }
  catch { return {state:'unavailable'} }
  const list=entries.map(e=>e.path).filter(p=>/^(crm|board)\/tasks\/[^/]+\.json$/.test(p))
  const paths=entries.some(e=>e.path==='manifest.json') ? ['manifest.json',...list] : list
  const files=await readSome(paths,()=>{})
  if(paths.some(p=>typeof files[p]!=='string')) return {state:'incomplete'}
  if(Object.hasOwn(files,'manifest.json')){
    try {
      const manifest=JSON.parse(files['manifest.json'])
      if(!manifest || typeof manifest!=='object' || Array.isArray(manifest)) return {state:'incomplete'}
    }catch{return {state:'incomplete'}}
  }
  const coverage=taskCoverage(crm,{list,files})
  if(coverage.state==='empty') return {state:'empty',total:0}
  if(coverage.state!=='complete') return {state:coverage.state}
  const {path,datasetId,recordRevision}=observed ?? {}
  if(!list.includes(path)) return {state:'missing'}
  const report=check({path,datasetId,recordRevision,recordText:files[path]})
  if(report.state==='Unverified') return {state:'unverified'}
  return {state:'checked',total:list.length,report}
}
