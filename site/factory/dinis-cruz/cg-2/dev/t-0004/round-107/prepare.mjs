import {readFileSync, writeFileSync} from 'node:fs'
import {inlineModel} from './dev/crm/vault-app/build.mjs'
import assert from 'node:assert/strict'
const read = path => readFileSync(path, 'utf8')
const file = 'trial/crm/vault-app/app.html'
let html = read(file)
function insert(marker, addition) {
  assert.equal(html.split(marker).length, 2, marker)
  html = html.replace(marker, () => addition + '\n' + marker)
}
insert('function taskPanel(countHeading)', 'const trialApi = (() => {\n' +
  inlineModel(read('title-preview.mjs')) + '})();\n' + read('reopen.js') + ';')
insert('    for (const task of tasks) {', '    if (!tasks.some(t => t.id === "t-0042")) attachTitleTrial(null);')
insert('      list.append(row);', '      attachTitleTrial(row);')
insert('.task-panel{overflow-wrap:anywhere}', `
.review-hint{display:block;font-weight:400;color:var(--ink);margin-top:4px}
.title-trial{padding:12px;border-top:1px solid var(--line)}
.title-trial input,.title-trial button{display:block;box-sizing:border-box;width:100%;min-height:44px;
  margin-top:8px;font:inherit;border:1px solid var(--accent);border-radius:8px;
  background:var(--panel);color:var(--ink);padding:8px;scroll-margin-block:30vh}
.title-trial button{font-weight:600;color:var(--accent);cursor:pointer}
`)
writeFileSync(file, html)
