// t-0004. Transform trusted exports in memory only. A navigation action
// performed while waiting already detaches the trigger and cancels this render.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const pins={
  candidate:['0c235adb9755ea81','025ac306e7223e15'],
  combined:['b01d9cf20ccaf7ee','73caa3c38105081a'],
  compat:['125611c3a4c7e2b9','a8ed184ea1d9579f']
}
export function pinned(name,sha){
  const s=readFileSync(name,'utf8')
  assert.ok(createHash('sha256').update(s).digest('hex').startsWith(sha),name)
  return s
}
export function study(source){
  const stat="class: 'stat', type: 'button', onclick:"
  const end='  render();\n  if (!trigger) ready();'
  for(const token of [stat,end])assert.equal(source.split(token).length,2,token)
  return source.replace(stat,"class: 'stat', type: 'button', 'data-stat-view': id, onclick:")
    .replace(end,`  // Sample at completion, not when the request began. Keep navigation
  // and overview cards distinct even when they lead to the same view.
  const active = trigger && document.activeElement;
  const nav = document.getElementById('nav');
  const view = active && nav.contains(active) && active.dataset.view;
  const admin = active && nav.contains(active) && active.matches('a.admin-link');
  const card = active && active.dataset.statView;
  render();
  if ((view || admin || card) && !active.isConnected && document.activeElement === document.body) {
    const target = card ? Array.from(document.querySelectorAll('button[data-stat-view]')).find(b => b.dataset.statView === card)
      : admin ? nav.querySelector('a.admin-link')
      : Array.from(nav.querySelectorAll('button[data-view]')).find(b => b.dataset.view === view);
    // The manifest can remove a destination. Stay in the current view.
    (target || nav.querySelector('button[data-view="overview"]'))?.focus();
  }
  if (!trigger) ready();`)
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const root='compat/out/'
  mkdirSync('study')
  for(const path of ['loader/index.html','crm-ui/index.html','crm-ui/app.js','crm-ui/app.css']){
    const pin={'loader/index.html':'0409f435dba4d16d','crm-ui/index.html':pins.compat[0],'crm-ui/app.js':pins.compat[1]}[path]
    const raw=pin?pinned(root+path,pin):readFileSync(root+path,'utf8')
    const output=path==='crm-ui/app.js'||path==='crm-ui/index.html'?study(raw):raw
    mkdirSync('study/'+path.split('/')[0],{recursive:true})
    writeFileSync('study/'+path,output,{flag:'wx'})
  }
}
