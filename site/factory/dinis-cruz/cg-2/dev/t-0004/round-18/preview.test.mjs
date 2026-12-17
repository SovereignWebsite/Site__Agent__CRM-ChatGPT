import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom/worker')
const html=readFileSync('preview.html','utf8')
assert.equal(html.split('// verifier begins\n')[1].split('// verifier ends')[0],
  readFileSync('check.mjs','utf8').replaceAll('export function ','function '))
const {document}=parseHTML(html)
runInNewContext(document.querySelector('script').textContent,{document,structuredClone})
const el=id=>document.getElementById(id)
const original=JSON.parse(el('records').textContent).reviewed
for(const option of document.querySelectorAll('option')){
  option.selected=true
  el('case').onchange()
  assert.equal(el('status').dataset.state,'unknown')
  assert.equal(JSON.parse(el('records').textContent).reader,null)
  await el('check').onclick()
  const expected=({same:'match',partial:'unknown',offline:'unknown'})[option.value]||'conflict'
  assert.equal(el('status').dataset.state,expected,option.value)
  assert.deepEqual(JSON.parse(el('records').textContent).reviewed,original)
  if(option.value==='offline'){
    await el('check').onclick()
    assert.equal(el('status').dataset.state,'match')
  }
  console.log(option.value,expected)
  option.selected=false
}
