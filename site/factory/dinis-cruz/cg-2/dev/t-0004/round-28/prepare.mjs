// Generate only in a disposable folder. Requires trusted round 24 and Design inputs.
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {study,css} from './actions.mjs'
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
    ['b688fa465d74321f','b542384193b52f1b'],['faf7d30502200389','e663d37527ae78a1'],
    ['d1d5c4f6b41d5f4b','0cd2df96fc2cf945'],['171dc8ea9e2d2013','f0189eb606bec4c6'],
    ['da9bc313d7ea8701','a33a524f97b9a1e5'],['cde5af21733e9a6b','342ca86435dd00a1']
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
  .replace('async function refresh(next){','async function refresh(next,move=true){')
  .replace('button.focus()','if(move)button.focus()')
  .replace('async function open(build,','export async function open(transform,build,')
  .replace('evaluate(delayCopy(js))','evaluate(delayCopy(transform(js)))')
  .replace('function(){focus=this;moves++}',`function(){
    if(focus===this)return
    const old=focus
    focus=this
    moves++
    old?.dispatchEvent(new CustomEvent('blur'))
    this.dispatchEvent(new CustomEvent('focus'))
    this.dispatchEvent(new CustomEvent('focusin',{bubbles:true}))
  }`)
  .replace('function(){scrolls++}', 'function(options){scrolls++;last=[this,options?.block];log.push(last)}')
  .replace(/  let observer[\s\S]*?  const ctx=/,`  const watchers=new Map()
  let last
  const log=[]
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
    trace:()=>log.splice(0),
    callbacks:target=>[...watchers].filter(([,set])=>set.has(target)).map(([o])=>o.cb),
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
const html=load('revised.html','af906c13f7ebe343')
if(!html.includes('</style>'))throw Error('Missing viewer styles')
write('actions.html', study(html).replace('</style>',css+'\n</style>'))
