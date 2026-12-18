// Synthetic snapshots for both DOM and browser runs. Preserve the selected
// record byte for byte during a move, including owner and updated_at.
export function route(files, from, outcome) {
  const a='crm/tasks/t-0042.json'
  const b='crm/tasks/t-0043.json'
  const other='board/tasks/t-0043.json'
  const old=from==='crm'?b:other
  const moved=old===b?other:b
  const first={...files[a],title:'Check agenda'}
  const second={...files[b],waiting_on:'Design',next_step_due:'2026-12-14'}
  const later={...first,title:' check   AGENDA ',stage:'waiting',waiting_on:'Dev'}
  const next=outcome==='move'?moved:old
  const after=outcome==='owner'?{...second,owner:'Review'}:second
  const initial={[a]:first,[old]:second}
  return {old,next,initial,failed:{
    other:{...initial,[a]:null},selected:{...initial,[old]:null},
    both:{[a]:null,[old]:null},duplicate:{...initial,[moved]:second}
  },retry:{[a]:later,[next]:after},back:initial}
}
