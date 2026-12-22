import fixture from './retry-fixture.cjs'
export function copy(root='crm', extended=true) {
  const pair=fixture()
  const files={}
  for(const [name,t] of Object.entries(pair)){
    if(extended){
      t.x_evidence={source:'synthetic-note-1',revision:'r2'}
      t.x_flags=[null,false,0,{note:'two  spaces'}]
      t.history=[{stage:t.stage,owner:t.owner,at:t.updated_at,by:t.owner,x_revision:'r1'}]
    }
    files[name.replace(/^crm/,root)]=JSON.stringify(t,null,2)+'\n'
  }
  const [path,other]=Object.keys(files)
  const request={path,baseText:files[path],title:'Review the two dates',by:'Design',at:'2026-12-22T09:00:00Z'}
  return {files,list:Object.keys(files),request,path,other}
}
