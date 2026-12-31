import fixture from './fixture.mjs'
import {BOARD_LAYOUT} from './crm.mjs'

export const encode=t=>JSON.stringify(t,null,2)+'\n'
export function example(root,stage='waiting'){
  const files={'manifest.json':encode(root==='board'?{layout:BOARD_LAYOUT}:{})}
  const list=[]
  for(const [name,t] of Object.entries(fixture)){
    const path=name.replace(/^crm/,root)
    list.push(path)
    files[path]=encode({...t,x_evidence:{revision:'r2',source:'synthetic-note-1'},
      x_flags:[null,false,0,{note:'two  spaces'}],
      history:[{stage:t.stage,owner:t.owner,by:t.owner,at:t.updated_at,x_revision:'r1'}]})
  }
  const path=root+'/tasks/t-0042.json'
  const t=JSON.parse(files[path])
  const proposal={schema:'crm.change-proposal/1',id:t.id,base:t.updated_at,owner:t.owner,
    requester:'Practice reviewer',stage,next_step:'Confirm both dates',
    reason:'Awaiting a reply',operation:'practice-01'}
  const binding={datasetId:'alpha001',path,recordRevision:'v1'}
  return {origin:{...binding,recordText:files[path],proposal:structuredClone(proposal)},
    current:{...binding,snapshot:{list,files}},proposal,actor:t.owner,writable:true,
    now:'2026-12-29T09:30:00Z'}
}
