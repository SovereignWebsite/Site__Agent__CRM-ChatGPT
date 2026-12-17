// In-memory substitutions for Tool PR 15 at d7ad55c. Do not edit a checkout.
import {localSuggestions} from './suggestions.mjs'
export function study(source) {
  function replace(from,to) {
    if(source.split(from).length!==2) throw Error('Review the pinned input before replay')
    source=source.replace(from,()=>to)
  }
  replace('function nextTaskId(v) {','function nextTaskId(v, suggested=[]) {')
  replace('  for (const t of v.tasks || []) include(t.id);',
    '  for (const id of suggested) include(id);\n  for (const t of v.tasks || []) include(t.id);')
  replace('function proposeTask(v, args, { crm,','function proposeTask(v, args, { suggested=[], crm,')
  replace('const id = nextTaskId(v),','const id = nextTaskId(v,suggested),')
  replace('function makeTaskTools({ v, crm,',
    localSuggestions.toString()+'\nconst suggestHere=localSuggestions()\nfunction makeTaskTools({ v, crm,')
  replace('const r = proposeTask(v, args, { crm, owner, by, now: now() });',
    'const r = suggestHere(v, suggested => proposeTask(v, args, { suggested, crm, owner, by, now: now() }));')
  return source
}
