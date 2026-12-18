// Generate only in a disposable folder. Requires trusted round 24 and Design inputs.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {study} from './anchor.mjs'
const hash=s=>createHash('sha256').update(s).digest('hex')
function load(file, prefix){
  const text=readFileSync(file,'utf8')
  if(!hash(text).startsWith(prefix))throw Error('Recheck '+file)
  return text
}
function write(file,text){
  writeFileSync(file,text,{flag:'wx'})
  console.log(file,hash(text).slice(0,16))
}
function repin(name,sha){
  let s=load('round24/'+name+'.mjs',sha)
  for(const [old,next] of [
    ['b688fa465d74321f','a2dce25083551c9d'],['faf7d30502200389','e371b87521a55acf'],
    ['d1d5c4f6b41d5f4b','819d7b87157d8aa4'],['171dc8ea9e2d2013','ead179c98b931606'],
    ['da9bc313d7ea8701','08cdbd5d8ebc8845'],['cde5af21733e9a6b','e237be7573b49f1f']
  ])s=s.replaceAll(old,next)
  return s
}
const mixed=repin('mixed','e3f18b471b9cf870')
  .replace('expand.click()\n  assert.ok(!a.observing())','expand.click()\n  assert.ok(a.observing())')
write('mixed.mjs',mixed)
write('reads.mjs',repin('reads','3c0afc45cf91a316'))
const host=mixed.slice(0,mixed.indexOf('// Same title'))
  .replace('async function open(build,','export async function open(transform,build,')
  .replace('evaluate(delayCopy(js))','evaluate(delayCopy(transform(js)))')
  .replace('resize(w,h){width=w;height=h;observer?.cb()},',
    'capture:()=>observer.cb, resize(h){height=h;observer?.cb()},')
write('run-host.mjs',host)
const html=load('adapted.html','d248d7ab08dcfdf1')
write('anchored.html',study(html))
