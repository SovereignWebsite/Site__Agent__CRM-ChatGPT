// Run once in a clean disposable folder containing trusted pinned inputs.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const read=p=>readFileSync(p,'utf8')
const digest=text=>createHash('sha256').update(text).digest('hex')
const write=(p,text)=>writeFileSync(p,text,{flag:'wx'})
function load(file,sha){
  const text=read(file)
  assert.ok(digest(text).startsWith(sha),file)
  return text
}
const pins=[
  ['b688fa465d74321f','d18310e0d09f2f23'],['faf7d30502200389','e371b87521a55acf'],
  ['d1d5c4f6b41d5f4b','9bc1b7279837581b'],['171dc8ea9e2d2013','ead179c98b931606'],
  ['da9bc313d7ea8701','8399fc11967311a0'],['cde5af21733e9a6b','e237be7573b49f1f']
]
function repin(name,sha){
  let s=load('round24/'+name+'.mjs',sha)
  for(const [old,next] of pins)s=s.replaceAll(old,next)
  return s
}
write('reads.mjs',repin('reads','3c0afc45cf91a316'))
const source=repin('mixed','e3f18b471b9cf870')
  // PR 14 now observes compact choices as well. Refresh must still disconnect.
  .replace('expand.click()\n  assert.ok(!a.observing())','expand.click()\n  assert.ok(a.observing())')
assert.ok(digest(source).startsWith('9e3fc9ac89ebcec9'))
write('mixed.mjs',source)
write('exercise.mjs',repin('exercise','51acf51d889a0782').replace("const variant='mixed'","const variant='revised'"))
await import('./exercise.mjs')
const html=load('revised.html','9dcb3f0b8c8c5ac5')
const css=read('fit.css')
assert.ok(!css.includes('<') && html.includes('</style>'))
const fitted=html.replace('</style>',()=>css+'\n</style>')
assert.equal(fitted.replace(css+'\n',''),html)
write('fitted.html',fitted)
console.log('fitted.html',digest(fitted))

// Expose the same host to a height-only test. Record requests to scroll
// the outer drawer. LinkeDOM cannot tell whether the browser actually did so.
const host=source.slice(0,source.indexOf('// Same title'))
  .replace('async function open(', 'export async function open(')
  .replace('function(){scrolls++}', 'function(opts){scrolls++;last=[this,opts?.block]}')
  .replace('let observer','let observer,last')
  .replace('resize(w,h){width=w;height=h;observer?.cb()},',
    'capture:()=>observer.cb, last:()=>last, resize(h){height=h;last=null;observer?.cb()},')
write('host.mjs',host)
