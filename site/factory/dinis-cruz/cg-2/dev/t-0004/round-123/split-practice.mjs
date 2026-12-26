// Reuse the practice viewer and its eight refresh steps. Only replace the
// synthetic host records, layout metadata and visible practice caption.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {splitFixture} from './split-fixture.mjs'
const encode=value=>JSON.stringify(value).replaceAll('<','\\u003c')
mkdirSync('split')
for (const root of ['crm','board']) {
  const name=root==='crm'?'practice.html':'board.html'
  const template=readFileSync(name,'utf8')
  const {path,other,files}=splitFixture(root)
  const data=/^  const \{files,path,other\}=.*$/gm
  const config=/^  const manifest=.*$/gm
  const label="'Practice · '+name"
  assert.equal(template.match(data)?.length,1)
  assert.equal(template.match(config)?.length,1)
  assert.equal(template.split(label).length,2)
  const records={[path]:files[path],[other]:files[other]}
  const meta={'manifest.json':files['manifest.json']}
  const html=template
    .replace(data,()=> '  const {files,path,other}='+encode({files:records,path,other}))
    .replace(config,()=> '  const manifest='+encode(meta))
    .replace(label,()=> "'Practice · Existing task in "+root+"/tasks · New tasks in "+other.split('/')[0]+"/tasks · '+name")
  writeFileSync('split/'+name,html,{flag:'wx'})
}
