// Apply only in memory to the pinned disposable build. No product files change.
import {taskGuard} from './guard.mjs'
export function study(html) {
  function edit(before,after){
    if(html.split(before).length!==2)throw Error('Review the pinned source before rebuilding')
    html=html.replace(before,()=>after)
  }
  edit('let taskIssues = 0;',taskGuard.toString()+'\nconst guard=taskGuard();\nlet taskIssues = 0;')
  edit('async function start(trigger) {','async function start(trigger) {\n  const ticket=guard.begin();')
  edit('  const issues = hasSg()', '  let issues = hasSg()')
  edit('  const model = CRM.readVault(', '  let model = CRM.readVault(')
  edit('  ALL = listing;',`  if (!issues && hasSg()) {
    const listed = listing.filter(f=>taskFile(f.path))
    const invalid = model.tasks.filter(t=>CRM.checkTask(model,t).length)
    const mismatch = listed.length !== model.tasks.length + model.gone.task.length
    if (mismatch || invalid.length) {
      issues = mismatch ? -1 : invalid.length
      model = CRM.readVault(Object.fromEntries(Object.entries(files).filter(([path,t]) =>
        t != null && !taskFile(path))))
    }
  }
  ALL = listing;`)
  edit('  if (!trigger) ready();','  guard.finish(ticket,!issues);\n  if (!trigger) ready();')
  // Rebuild tools at the start of each turn. Retain session limits and log.
  edit('function createAgent({ provider, tools,','function createAgent({ provider, tools: sourceTools,')
  edit('  const system = agentSystemPrompt(tools, { person });','')
  edit('    const messages = [{ role: \'system\', content: system }, ...history,',`    const tools = typeof sourceTools === 'function' ? sourceTools() : sourceTools;
    const system = agentSystemPrompt(tools,{person});
    const messages = [{ role: 'system', content: system }, ...history,`)
  edit('        const tools = [\n          ...AGENT_TOOLS.makeReadTools','        const tools = () => [\n          ...AGENT_TOOLS.makeReadTools')
  edit("        const tools = () => [","        const tools = () => { const owner = V?.manifest?.owner || ''; return [")
  edit('        ];\n        return AGENT.createAgent', '        ] };\n        return AGENT.createAgent')
  edit('...(taskIssues ? [] : AGENT_TOOLS.makeTaskTools','...guard.tools(() => AGENT_TOOLS.makeTaskTools')
  const previous=html.split('\n').find(line=>line.includes('onConfirm: async (p) => ({ copy:'))
  edit(previous,previous.replace('=> ({ copy:', '=> guard.confirm(p, p => ({ copy:').replace(' }),',' })),'))
  return html
}
