// Insert the reusable reader into the pinned Design 020 keyboard study.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash = text => createHash('sha256').update(text).digest('hex')
const base = readFileSync('design.html','utf8')
assert.equal(hash(base),'3071803c528943fbdadc415a6dba834f1ebcd8b017ad45ce235dc0c693b2e10b')
const start = base.indexOf('class LinkConflict extends Error')
const end = base.indexOf('function simulate(copy,mode)',start)
assert.ok(start>0 && end>start)
const reader = readFileSync(new URL('inventory.mjs',import.meta.url),'utf8').replace(/^export /gm,'')
const html = base.slice(0,start)+reader+base.slice(end)
writeFileSync('review.html',html,{flag:'wx'})
console.log(hash(html))
