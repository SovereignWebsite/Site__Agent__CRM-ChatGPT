// Generate only in a disposable folder. Requires trusted round 24 and Design inputs.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {study} from './watch.mjs'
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
    ['b688fa465d74321f','942461310ca4e33c'],['faf7d30502200389','a1a619dc368eba77'],
    ['d1d5c4f6b41d5f4b','5cc3287c49545fe6'],['171dc8ea9e2d2013','c5aec41b1b6bb261'],
    ['da9bc313d7ea8701','7dd897b8a9da680e'],['cde5af21733e9a6b','66ef036239a7ab75']
  ])s=s.replaceAll(old,next)
  return s
}
const mixed=repin('mixed','e3f18b471b9cf870')
  .replace('expand.click()\n  assert.ok(!a.observing())','expand.click()\n  assert.ok(a.observing())')
write('mixed.mjs',mixed)
write('reads.mjs',repin('reads','3c0afc45cf91a316'))
// LinkeDOM supplies nodes and event listeners. Simulate focus transitions
// and deliver one resize callback per affected observer, even for two targets.
const host=mixed.slice(0,mixed.indexOf('// Same title'))
  .replace('async function open(build,','export async function open(transform,build,')
  .replace('evaluate(delayCopy(js))','evaluate(delayCopy(transform(js)))')
  .replace('function(){focus=this;moves++}',`function(){
    if(focus===this)return
    const old=focus
    focus=this
    moves++
    old?.dispatchEvent(new CustomEvent('blur'))
    this.dispatchEvent(new CustomEvent('focus'))
  }`)
  .replace('function(){scrolls++}', 'function(options){scrolls++;last=[this,options?.block]}')
  .replace(/  let observer[\s\S]*?  const ctx=/,`  const watchers=new Map()
  let last
  class ResizeObserver {
    constructor(cb){this.cb=cb}
    observe(target){
      if(!watchers.has(this))watchers.set(this,new Set())
      watchers.get(this).add(target)
    }
    disconnect(){watchers.delete(this)}
  }
  const ctx=`)
  .replace(/    resize\(w,h\)[\s\S]*?    active:/,`    capture:()=>[...watchers.keys()].map(o=>o.cb),
    count:()=>watchers.size,
    resize(h,copy,copyChanged){
      height=h
      last=null
      for(const [observer,targets] of [...watchers]){
        if(targets.has(panel)||(copyChanged&&targets.has(copy)))observer.cb()
      }
      return last
    },
    active:`)
write('host.mjs',host)
const html=load('candidate.html','56d2c80b47b776b1')
write('watch.html',study(html))
